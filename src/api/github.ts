import { listMockDirectory, mockRepositories } from '@/data/mock-github';
import type { DirectoryEntry, Repository } from './types';

// 仮APIでも存在しないリソースの取得はエラーとして扱う。
export class GithubApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'GithubApiError';
  }
}

// 通信待機の表示を確認できるよう、応答までの時間を再現する。
async function waitForResponse() {
  await new Promise<void>((resolve) => setTimeout(resolve, 450));
}

// 将来はこの関数の内部をGitHub REST APIへの通信に置き換える。
export async function fetchRepositories(): Promise<Repository[]> {
  await waitForResponse();
  return mockRepositories;
}

// 指定リポジトリ・ブランチ・フォルダー直下の一覧だけを取得する。
export async function fetchDirectory(repositoryId: string, branch: string, path: string): Promise<DirectoryEntry[]> {
  await waitForResponse();
  const repository = mockRepositories.find((item) => item.id === repositoryId);
  if (!repository || repository.default_branch !== branch) {
    throw new GithubApiError('リポジトリまたはブランチが見つかりません。', 404);
  }

  // ルート以外は親フォルダーに該当するディレクトリが存在するか確認する。
  if (path) {
    const parentPath = path.split('/').slice(0, -1).join('/');
    const exists = listMockDirectory(repositoryId, parentPath).some(
      (entry) => entry.path === path && entry.type === 'dir'
    );
    if (!exists) {
      throw new GithubApiError('フォルダーが見つかりません。', 404);
    }
  }

  return listMockDirectory(repositoryId, path);
}

