import { queryOptions } from '@tanstack/react-query';
import { fetchDirectory, fetchRepositories } from './github';

// 一覧は画面間で同じキャッシュを共有する。
export const repositoriesQueryOptions = queryOptions({
  queryKey: ['github', 'mock', 'repositories'],
  queryFn: fetchRepositories,
});

// リポジトリ、ブランチ、パスの組み合わせで一覧キャッシュを分離する。
export function directoryQueryOptions(repositoryId: string, branch: string, path: string) {
  return queryOptions({
    queryKey: ['github', 'mock', 'directory', repositoryId, branch, path],
    queryFn: () => fetchDirectory(repositoryId, branch, path),
    enabled: Boolean(repositoryId && branch),
  });
}

