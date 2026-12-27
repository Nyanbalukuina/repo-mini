import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/providers/auth-provider';
import { fetchDirectory, fetchFileContent, fetchRepositories } from './github';
import type { DirectoryEntry } from './types';

// アカウントと Web デモを区別し、一覧のキャッシュは画面間で共有する。
export function useRepositories() {
  const { login, reader } = useAuth();
  return useQuery({
    queryKey: ['github', login ?? null, 'repositories'],
    queryFn: ({ signal }) => fetchRepositories(reader?.(signal)),
    enabled: !reader || !!login,
  });
}

// リポジトリ一覧で確認できた既定ブランチのフォルダーだけを取得する。
export function useDirectory(repositoryId: string, branch: string, path: string) {
  const { login, reader } = useAuth();
  return useQuery({
    queryKey: ['github', login ?? null, 'directory', repositoryId, branch, path],
    queryFn: ({ signal }) => fetchDirectory(repositoryId, branch, path, reader?.(signal)),
    enabled: (!reader || !!login) && !!repositoryId && !!branch,
  });
}

// 更新されたファイルは SHA の変化で再取得し、本文を開くまでは通信しない。
export function useFileContent(repositoryId: string, branch: string, entry: DirectoryEntry, visible: boolean) {
  const { login, reader } = useAuth();
  return useQuery({
    queryKey: ['github', login ?? null, 'file', repositoryId, branch, entry.path, entry.sha],
    queryFn: ({ signal }) => fetchFileContent(repositoryId, branch, entry.path, reader?.(signal)),
    enabled: visible && (!reader || !!login) && !!repositoryId && !!branch && !!entry.path,
  });
}
