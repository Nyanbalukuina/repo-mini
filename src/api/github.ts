import { getMockFileContent, listMockDirectory, mockRepositoryResponse } from '@/data/mock-github';
import { mockGithubFetch, MOCK_INSTALLATION_ID } from './mock-github-fetch';
import type { DirectoryEntry, GithubRepository, Repository } from './types';

// APIエラーの種類を保持し、画面側で現在の言語に合わせて案内する。
type GithubApiErrorCode = 'network' | 'unauthorized' | 'forbidden' | 'rateLimit' | 'unsupported' | 'invalidContents'
  | 'repositoriesFetchFailed' | 'repositoriesResponseInvalid' | 'repositoryOrBranchNotFound' | 'folderNotFound' | 'fileNotFound';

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

const origin = 'https://api.github.com';
type GithubFetch = (url: string, init?: RequestInit) => Promise<Response>;
export type GithubReader = (signal: AbortSignal) => GithubFetch;

// 認証情報を送信する先は GitHub API に限定し、画面を離れたら通信を中止する。
export function createGithubReader(access: string, onUnauthorized: () => void): GithubReader {
  return signal => async (url, init) => {
    if (!url.startsWith(origin + '/') || !access || signal.aborted) {
      throw new GithubApiError('Invalid request', 401, 'unauthorized');
    }
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort);
    const timer = setTimeout(abort, 25000);
    try {
      const headers = new Headers(init?.headers);
      headers.set('Authorization', 'Bearer ' + access);
      headers.set('User-Agent', 'RepoMini');
      headers.set('X-GitHub-Api-Version', '2026-03-10');
      const response = await fetch(url, { method: 'GET', headers, signal: controller.signal });
      if (response.status === 401) {
        if (!signal.aborted) onUnauthorized();
        throw new GithubApiError('Unauthorized', 401, 'unauthorized');
      }
      if (response.status === 403 || response.status === 429) {
        const limited = response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after');
        throw new GithubApiError('Access restricted', response.status, limited ? 'rateLimit' : 'forbidden');
      }
      return response;
    } catch (error) {
      if (error instanceof GithubApiError) throw error;
      throw new GithubApiError('Connection failed', 0, 'network');
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  };
}

// インストールとリポジトリの一覧でページ取得と応答検証を共有する。
async function pages<T>(path: string, field: string, request: GithubFetch): Promise<T[]> {
  const items: T[] = [];
  const visited = new Set<string>();
  let url: string | undefined = origin + path + '?per_page=100';
  while (url) {
    if (!url.startsWith(origin + '/') || visited.has(url)) {
      throw new GithubApiError('Invalid pagination', 502, 'repositoriesResponseInvalid');
    }
    visited.add(url);
    const response = await request(url, { headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new GithubApiError('Request failed', response.status, 'repositoriesFetchFailed');
    const body = await response.json().catch(() => null);
    if (!Array.isArray(body?.[field])) throw new GithubApiError('Invalid list', 502, 'repositoriesResponseInvalid');
    items.push(...body[field]);
    url = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/i)?.[1];
  }
  return items;
}

// GitHub App で利用できるインストールごとに許可済みリポジトリを列挙する。
export async function fetchRepositories(request?: GithubFetch): Promise<Repository[]> {
  const installations = request
    ? await pages<{ id: number }>('/user/installations', 'installations', request)
    : [{ id: MOCK_INSTALLATION_ID }];
  const repositories = new Map<string, Repository>();
  for (const { id } of installations) {
    if (!Number.isSafeInteger(id)) throw new GithubApiError('Invalid installation', 502, 'repositoriesResponseInvalid');
    const list = await pages<GithubRepository>('/user/installations/' + id + '/repositories', 'repositories', request ?? mockGithubFetch);
    for (const repo of list) {
      if (!repo?.full_name || !repo.owner?.login || !repo.default_branch || !repo.updated_at) {
        throw new GithubApiError('Invalid repository', 502, 'repositoriesResponseInvalid');
      }
      repositories.set(repo.full_name, toRepository(repo));
    }
  }
  return [...repositories.values()];
}

// 日本語・空白・記号を含むパスとブランチ名を個別にエンコードする。
async function contents(request: GithubFetch, repo: string, branch: string, path: string, file: boolean) {
  const segments = [...repo.split('/'), 'contents', ...(path ? path.split('/') : [])];
  if (segments.some(item => !item || item === '.' || item === '..')) {
    throw new GithubApiError('Invalid path', 400, 'invalidContents');
  }
  const url = origin + '/repos/' + segments.map(encodeURIComponent).join('/') + '?ref=' + encodeURIComponent(branch);
  const response = await request(url, {
    headers: { Accept: file ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' },
  });
  if (!response.ok) {
    const missing = file ? 'fileNotFound' : path ? 'folderNotFound' : 'repositoryOrBranchNotFound';
    throw new GithubApiError('Contents unavailable', response.status, response.status === 404 ? missing : 'network');
  }
  return response;
}

// 仮APIで指定したリポジトリとブランチが存在するか確認する。
function validateMockRepository(repositoryId: string, branch: string) {
  const repository = mockRepositoryResponse.repositories.find((item) => item.full_name === repositoryId);
  if (!repository || repository.default_branch !== branch) {
    throw new GithubApiError('Repository or branch not found.', 404, 'repositoryOrBranchNotFound');
  }
}

// 指定リポジトリ・ブランチ・フォルダー直下の一覧だけを取得する。
export async function fetchDirectory(repositoryId: string, branch: string, path: string, request?: GithubFetch): Promise<DirectoryEntry[]> {
  if (request) {
    const response = await contents(request, repositoryId, branch, path, false);
    const entries = await response.json().catch(() => null);
    if (!Array.isArray(entries)) throw new GithubApiError('Invalid directory', 422, 'invalidContents');
    // シンボリックリンクとサブモジュールを除き、表示に必要な情報を検証する。
    const visible = entries.filter(item => (item?.type === 'dir' || item?.type === 'file') && !item.submodule_git_url);
    if (visible.some(item => typeof item.name !== 'string' || typeof item.path !== 'string'
      || typeof item.sha !== 'string' || typeof item.size !== 'number')) {
      throw new GithubApiError('Invalid entry', 422, 'invalidContents');
    }
    return visible
      .map(({ name, path, type, size, sha }) => ({ name, path, type, size, sha }))
      .sort((a, b) => Number(b.type === 'dir') - Number(a.type === 'dir') || a.name.localeCompare(b.name));
  }

  // Web のデモでは従来の階層を使用する。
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

// 選択したファイルのみを UTF-8 で読み込み、バイナリは表示しない。
export async function fetchFileContent(repositoryId: string, branch: string, path: string, request?: GithubFetch): Promise<string> {
  if (request) {
    // 既知の画像・動画・圧縮ファイルは本文をダウンロードしない。
    if (/\.(?:png|jpe?g|gif|webp|heic|avif|ico|pdf|mp[34]|mov|zip|gz|7z|woff2?|ttf|exe|wasm)$/i.test(path)) {
      throw new GithubApiError('Binary file', 415, 'unsupported');
    }
    const response = await contents(request, repositoryId, branch, path, true);
    const text = await response.text();
    if (text.includes('\0') || text.startsWith('%PDF-')) throw new GithubApiError('Binary file', 415, 'unsupported');
    return text;
  }

  // Web のデモ用本文を取得する。
  await waitForResponse();
  validateMockRepository(repositoryId, branch);
  const content = getMockFileContent(repositoryId, path);
  if (typeof content !== 'string') {
    throw new GithubApiError('File not found.', 404, 'fileNotFound');
  }
  return content;
}

