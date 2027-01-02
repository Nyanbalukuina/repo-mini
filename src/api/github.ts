import { fromByteArray, toByteArray } from 'base64-js';
import { getMockFileContent, listMockDirectory, mockRepositoryResponse } from '@/data/mock-github';
import { mockGithubFetch, MOCK_INSTALLATION_ID } from './mock-github-fetch';
import type { DirectoryEntry, GithubRepository, Repository } from './types';

// APIエラーの種類を保持し、画面側で現在の言語に合わせて案内する。
type GithubApiErrorCode = 'folderInUse' | 'localStorage' | 'batchConflict' | 'cleanup' | 'conflict' | 'duplicate' | 'saveFailed' | 'invalidName' | 'saveUnknown'
  | 'network' | 'unauthorized' | 'forbidden' | 'rateLimit' | 'unsupported' | 'invalidContents'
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
function toRepository(repository: GithubRepository, owned: boolean, collaborator: boolean, writable: boolean): Repository {
  return {
    owned, collaborator, writable,
    organization: repository.owner.type === 'Organization',
    githubId: repository.id,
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
export function transport(access: string, onUnauthorized: (() => void) | undefined, method: 'GET' | 'PUT' | 'POST' | 'PATCH'): GithubReader {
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
      const response = await fetch(url, { method, body: init?.body, headers, signal: controller.signal });
      if (response.status === 401) {
        if (!signal.aborted) onUnauthorized?.();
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

// 通常の取得処理には読み取り専用の通信だけを渡す。
export function createGithubReader(access: string, onUnauthorized: () => void) {
  return transport(access, onUnauthorized, 'GET');
}

// インストールとリポジトリの一覧でページ取得と応答検証を共有する。
async function pages<T>(path: string, field: string | null, request: GithubFetch): Promise<T[]> {
  const items: T[] = [];
  const visited = new Set<string>();
  let url: string | undefined = origin + path + (path.includes('?') ? '&' : '?') + 'per_page=100';
  while (url) {
    if (!url.startsWith(origin + '/') || visited.has(url)) {
      throw new GithubApiError('Invalid pagination', 502, 'repositoriesResponseInvalid');
    }
    visited.add(url);
    const response = await request(url, { headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new GithubApiError('Request failed', response.status, 'repositoriesFetchFailed');
    const body = await response.json().catch(() => null);
    const rows = field ? body?.[field] : body;
    if (!Array.isArray(rows)) throw new GithubApiError('Invalid list', 502, 'repositoriesResponseInvalid');
    items.push(...rows);
    url = response.headers.get('link')?.match(/<([^>]+)>;\s*rel="next"/i)?.[1];
  }
  return items;
}

// インストールごとに付与された権限と管理先を保持する。
interface Installation {
  id: number;
  account?: { login: string; type: string };
  permissions?: { contents?: string };
  suspended_at?: string | null;
}

// GitHub が明示的なアクセスを認めたリポジトリを参加形態別に照合する。
export async function fetchRepositories(request?: GithubFetch, userId?: number) {
  const installations: Installation[] = request
    ? await pages<Installation>('/user/installations', 'installations', request)
    : [{ id: MOCK_INSTALLATION_ID }];
  const repositories = new Map<number, Repository>();
  const candidates: { repo: GithubRepository; write: boolean }[] = [];
  for (const installation of installations) {
    const { id, permissions, suspended_at } = installation;
    if (!Number.isSafeInteger(id)) throw new GithubApiError('Invalid installation', 502, 'repositoriesResponseInvalid');
    const contents = permissions?.contents;
    if (request && (suspended_at || (contents !== 'read' && contents !== 'write'))) continue;
    const list = await pages<GithubRepository>('/user/installations/' + id + '/repositories', 'repositories', request ?? mockGithubFetch);
    for (const repo of list) {
      if (!Number.isSafeInteger(repo?.id) || !repo.full_name || !repo.owner?.login || !repo.default_branch || !repo.updated_at) {
        throw new GithubApiError('Invalid repository', 502, 'repositoriesResponseInvalid');
      }
      if (!repo.disabled) candidates.push({ repo, write: contents === 'write' });
    }
  }

  // 公開されているだけのリポジトリは候補に含まれても表示しない。
  const members = new Map<number, GithubRepository>();
  const collaborators = new Set<number>();
  if (request && candidates.length) {
    for (const row of await pages<GithubRepository>('/user/repos', null, request)) members.set(row.id, row);
    if (candidates.some(({ repo }) => repo.owner.id !== userId)) {
      for (const row of await pages<GithubRepository>('/user/repos?affiliation=collaborator', null, request)) collaborators.add(row.id);
    }
  }
  for (const { repo, write } of candidates) {
    const owned = !request || repo.owner.id === userId;
    const collaborator = collaborators.has(repo.id);
    const member = members.get(repo.id);
    if (request && (!member || (!owned && !collaborator && repo.owner.type !== 'Organization'))) continue;
    const permissions = member?.permissions ?? repo.permissions;
    if (permissions?.pull === false) continue;
    const writable = write && permissions?.push === true && !repo.archived && !member?.archived;
    repositories.set(repo.id, toRepository(repo, owned, collaborator, writable));
  }
  return { repositories: [...repositories.values()], installations: request ? installations : [] };
}

// 日本語・空白・記号を含むパスとブランチ名を個別にエンコードする。
function contentsUrl(repo: string, path: string) {
  const segments = [...repo.split('/'), 'contents', ...(path ? path.split('/') : [])];
  if (segments.some(item => !item || item === '.' || item === '..')) {
    throw new GithubApiError('Invalid path', 400, 'invalidContents');
  }
  return origin + '/repos/' + segments.map(encodeURIComponent).join('/');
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
    const response = await request(contentsUrl(repositoryId, path) + '?ref=' + encodeURIComponent(branch));
    if (!response.ok) {
      const missing = path ? 'folderNotFound' : 'repositoryOrBranchNotFound';
      throw new GithubApiError('Directory unavailable', response.status, response.status === 404 ? missing : 'network');
    }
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
export async function fetchFileContent(repositoryId: string, branch: string, entry: DirectoryEntry, request?: GithubFetch): Promise<string> {
  const { path, sha } = entry;
  if (request) {
    // 既知の画像・動画・圧縮ファイルは本文をダウンロードしない。
    if (/\.(?:png|jpe?g|gif|webp|heic|avif|ico|pdf|mp[34]|mov|zip|gz|7z|woff2?|ttf|exe|wasm)$/i.test(path)) {
      throw new GithubApiError('Binary file', 415, 'unsupported');
    }
    // 一覧で選んだ SHA の本文を読み、保存時の競合判定と同じ版に固定する。
    const repo = repositoryId.split('/').map(encodeURIComponent).join('/');
    const response = await request(origin + '/repos/' + repo + '/git/blobs/' + encodeURIComponent(sha));
    if (!response.ok) throw new GithubApiError('Blob unavailable', response.status, response.status === 404 ? 'fileNotFound' : 'network');
    const blob = await response.json();
    if (blob.sha !== sha || blob.encoding !== 'base64' || typeof blob.content !== 'string') {
      throw new GithubApiError('Invalid blob', 422, 'invalidContents');
    }
    // UTF-8 の再変換で一致しないデータは編集させず、先頭の BOM も保持する。
    const encoded = blob.content.replace(/\s/g, '');
    const bytes = toByteArray(encoded);
    const bom = bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191;
    const text = (bom ? '\uFEFF' : '') + new TextDecoder().decode(bytes.subarray(bom ? 3 : 0));
    if (text.includes('\0') || text.startsWith('%PDF-') || fromByteArray(new TextEncoder().encode(text)) !== encoded) {
      throw new GithubApiError('Unsupported encoding', 415, 'unsupported');
    }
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

// 既存ファイルのパスと SHA は編集開始時の値を使い、新規作成では SHA を送らない。
export interface FileChange {
  writable: boolean;
  repositoryId: string;
  branch: string;
  folder: string;
  name: string;
  text: string;
  original: DirectoryEntry | null;
}

// 現在のフォルダー直下に作成できるファイル名だけを受け付ける。
export function validFilename(name: string) {
  return !!name.trim() && name !== '.' && name !== '..' && !/[/\\\x00-\x1f\x7f]/.test(name);
}

// 明示的な保存操作につき一度だけ Contents API へ送信し、成功した版を返す。
export function createFileSaver(access: string) {
  const put = transport(access, undefined, 'PUT');
  return async (change: FileChange, signal: AbortSignal): Promise<DirectoryEntry> => {
    if (!change.writable) throw new GithubApiError('Read only', 403, 'forbidden');
    const { repositoryId, branch, folder, name, text, original } = change;
    if (!original && !validFilename(name)) throw new GithubApiError('Invalid name', 400, 'invalidName');
    if (original && !original.sha) throw new GithubApiError('Missing SHA', 409, 'conflict');
    const path = original?.path ?? (folder ? folder + '/' + name : name);
    if (text.includes('\0')) throw new GithubApiError('Binary file', 415, 'unsupported');
    const bytes = new TextEncoder().encode(text);
    const response = await put(signal)(contentsUrl(repositoryId, path), {
      headers: { 'Content-Type': 'application/json', Accept: 'application/vnd.github+json' },
      body: JSON.stringify({
        message: (original ? 'Update ' : 'Create ') + path,
        branch, sha: original?.sha, content: fromByteArray(bytes),
      }),
    });
    if (response.status === 409 || (original && response.status === 404)) {
      throw new GithubApiError('Conflict', response.status, 'conflict');
    }
    // GitHub は同名ファイルへの SHA なしの書き込みを 422 で拒否する。
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const duplicate = !original && response.status === 422 && /\bsha\b|already exists/i.test(result?.message ?? '');
      throw new GithubApiError('Save rejected', response.status, duplicate ? 'duplicate' : 'saveFailed');
    }
    if (!result?.content?.sha || !result.commit?.sha) throw new GithubApiError('Unknown result', 502, 'saveUnknown');
    return { name: original?.name ?? name, path, type: 'file', size: bytes.length, sha: result.content.sha };
  };
}
