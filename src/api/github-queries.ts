import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useChanges } from '@/providers/changes-provider';
import { useAuth } from '@/providers/auth-provider';
import { fetchDirectory, fetchFileContent, fetchRepositories } from './github';
import { directoryRows, isLocalFolder } from './file-actions';
import type { DirectoryEntry } from './types';

// アカウントと Web デモを区別し、一覧のキャッシュは画面間で共有する。
export function useRepositories() {
  const { login, reader, userId } = useAuth();
  const cache = useQueryClient();
  return useQuery({
    queryKey: ['github', login ?? null, 'repositories'],
    refetchOnWindowFocus: 'always',
    queryFn: async ({ signal }) => {
      const result = await fetchRepositories(reader?.(signal), userId);
      // アクセス解除済みの本文とフォルダーを再利用しない。
      const allowed = new Set(result.repositories.map(repo => repo.id));
      if (!signal.aborted) cache.removeQueries({ predicate: ({ queryKey: [key, account, kind, id] }) =>
        key === 'github' && account === (login ?? null) && (kind === 'file' || kind === 'directory') && !allowed.has(String(id)),
      });
      return result;
    },
    enabled: !reader || !!login,
  });
}

// リポジトリ一覧で確認できた既定ブランチのフォルダーだけを取得する。
export function useDirectory(repositoryId: string, branch: string, path: string) {
  const { login, reader } = useAuth();
  const { items } = useChanges();
  const local = isLocalFolder(items, path);
  const query = useQuery({
    queryKey: ['github', login ?? null, 'directory', repositoryId, branch, path],
    queryFn: ({ signal }) => fetchDirectory(repositoryId, branch, path, reader?.(signal)),
    enabled: !local && (!reader || !!login) && !!repositoryId && !!branch,
  });
  // コミット前のフォルダーは GitHub に問い合わせない。
  if (local) return { data: directoryRows([], items, path), isPending: false, isFetching: false, isSuccess: true, error: null, refetch: () => {} };
  return { ...query, data: query.data && directoryRows(query.data, items, path) };
}

// 更新されたファイルは SHA の変化で再取得し、本文を開くまでは通信しない。
export function useFileContent(repositoryId: string, branch: string, entry: DirectoryEntry) {
  const { login, reader } = useAuth();
  // 端末保存済みの本文は GitHub のキャッシュと混ぜずに優先表示する。
  const local = useChanges().items.find(item => item.entry.path === entry.path)?.text;
  const query = useQuery({
    queryKey: ['github', login ?? null, 'file', repositoryId, branch, entry.path, entry.sha],
    queryFn: ({ signal }) => fetchFileContent(repositoryId, branch, entry, reader?.(signal)),
    enabled: local === undefined && (!reader || !!login) && !!repositoryId && !!branch && !!entry.path,
  });
  return local === undefined ? query : { data: local, isPending: false, error: null, refetch: query.refetch };
}

// 保存直後に新しい SHA と本文を反映し、一覧はバックグラウンドで再同期する。
export function useSavedFile(repositoryId: string, branch: string, folder: string) {
  const { login } = useAuth();
  const cache = useQueryClient();
  return (entry: DirectoryEntry, text: string) => {
    const directory = ['github', login, 'directory', repositoryId, branch, folder];
    void cache.cancelQueries({ queryKey: directory, exact: true });
    cache.setQueryData(['github', login, 'file', repositoryId, branch, entry.path, entry.sha], text);
    cache.setQueryData<DirectoryEntry[]>(directory, old => [
      ...(old ?? []).filter(item => item.path !== entry.path), entry,
    ].sort((a, b) => Number(b.type === 'dir') - Number(a.type === 'dir') || a.name.localeCompare(b.name)));
    void cache.invalidateQueries({ queryKey: directory, exact: true });
    void cache.invalidateQueries({ queryKey: ['github', login, 'repositories'] });
  };
}
