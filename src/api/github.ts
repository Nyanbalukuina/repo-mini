import { getMockFileContent, listMockDirectory, mockRepositoryResponse } from '@/data/mock-github';
import { mockGithubFetch, MOCK_INSTALLATION_ID } from './mock-github-fetch';
import type { DirectoryEntry, GithubInstallationRepositoriesResponse, GithubRepository, Repository } from './types';

// APIエラーの種類を保持し、画面側で現在の言語に合わせて案内する。
type GithubApiErrorCode = 'repositoriesFetchFailed' | 'repositoriesResponseInvalid' | 'repositoryOrBranchNotFound' | 'folderNotFound' | 'fileNotFound';

export class GithubApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code?: GithubApiErrorCode) {
    super(message);
    this.name = 'GithubApiError';
  }
}

// 通信待機の表示を確認できるよう、応答までの時間を再現する。
async function waitForResponse() {
  await new Promise<void>((resolve) => setTimeout(resolve, 450));
}

// 生のレスポンスを画面表示と既存のフォルダー管理で利用する共通型に変換する。
function toRepository(repository: GithubRepository): Repository {
  return {
    id: repository.full_name,
    owner: repository.owner.login,
    name: repository.name,
    description: repository.description ?? '',
    private: repository.private,
    default_branch: repository.default_branch,
    language: repository.language ?? '',
    updated_at: repository.updated_at,
  };
}

type GithubFetch = (url: string, init?: RequestInit) => Promise<Response>;

// インストール単位の取得処理。Linkヘッダーのnextに従って全ページを取得する。
export async function fetchInstallationRepositories(installationId: number, request: GithubFetch): Promise<Repository[]> {
  let nextUrl: string | undefined = 'https://api.github.com/user/installations/' + installationId + '/repositories?per_page=100';
  const repositories: Repository[] = [];

  while (nextUrl) {
    const response = await request(nextUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10',
      },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
        ? body.message
        : 'Could not load the repository list.';
      throw new GithubApiError(message, response.status, 'repositoriesFetchFailed');
    }

    // 想定するJSONレスポンス形式を確認してから画面用データへ変換する。
    if (!body || typeof body !== 'object' || !('total_count' in body) || typeof body.total_count !== 'number'
      || !('repositories' in body) || !Array.isArray(body.repositories)) {
      throw new GithubApiError('The repository list response is invalid.', 502, 'repositoriesResponseInvalid');
    }
    const payload = body as GithubInstallationRepositoriesResponse;
    repositories.push(...payload.repositories.map(toRepository));
    nextUrl = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/i)?.[1];
  }

  return repositories;
}

// デモでは同じ取得処理に仮のFetch APIを渡す。認証後は実通信へ差し替える。
export async function fetchRepositories(): Promise<Repository[]> {
  return fetchInstallationRepositories(MOCK_INSTALLATION_ID, mockGithubFetch);
}

// 仮APIで指定したリポジトリとブランチが存在するか確認する。
function validateMockRepository(repositoryId: string, branch: string) {
  const repository = mockRepositoryResponse.repositories.find((item) => item.full_name === repositoryId);
  if (!repository || repository.default_branch !== branch) {
    throw new GithubApiError('Repository or branch not found.', 404, 'repositoryOrBranchNotFound');
  }
}

// 指定リポジトリ・ブランチ・フォルダー直下の一覧だけを取得する。
export async function fetchDirectory(repositoryId: string, branch: string, path: string): Promise<DirectoryEntry[]> {
  await waitForResponse();
  validateMockRepository(repositoryId, branch);

  // ルート以外は親フォルダーに該当するディレクトリが存在するか確認する。
  if (path) {
    const parentPath = path.split('/').slice(0, -1).join('/');
    const exists = listMockDirectory(repositoryId, parentPath).some(
      (entry) => entry.path === path && entry.type === 'dir'
    );
    if (!exists) {
      throw new GithubApiError('Folder not found.', 404, 'folderNotFound');
    }
  }

  return listMockDirectory(repositoryId, path);
}

// 指定されたファイルの本文だけを仮APIから個別に取得する。
export async function fetchFileContent(repositoryId: string, branch: string, path: string): Promise<string> {
  await waitForResponse();
  validateMockRepository(repositoryId, branch);
  const content = getMockFileContent(repositoryId, path);
  if (typeof content !== 'string') {
    throw new GithubApiError('File not found.', 404, 'fileNotFound');
  }
  return content;
}

