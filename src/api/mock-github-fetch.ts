import { mockRepositoryResponse } from '@/data/mock-github';

// 認証後に取得されるインストールIDの代わりにデモ用のIDを使用する。
export const MOCK_INSTALLATION_ID = 60001;
const repositoryPath = '/user/installations/' + MOCK_INSTALLATION_ID + '/repositories';
const apiOrigin = 'https://api.github.com';

// JSON本文・ステータス・ヘッダーを持つFetch API互換のレスポンスを生成する。
function jsonResponse(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

// GitHubのLinkヘッダーと同じ形式でページ間のリンクを返す。
function paginationLinks(page: number, perPage: number, total: number): Record<string, string> {
  const lastPage = Math.ceil(total / perPage);
  if (lastPage <= 1) return {};
  const url = apiOrigin + repositoryPath + '?per_page=' + perPage + '&page=';
  const links: string[] = [];
  if (page > 1) links.push('<' + url + (page - 1) + '>; rel="prev"');
  if (page < lastPage) links.push('<' + url + (page + 1) + '>; rel="next"');
  links.push('<' + url + lastPage + '>; rel="last"', '<' + url + '1>; rel="first"');
  return { Link: links.join(', ') };
}

// 実際のネットワークを使わず、GitHubの一覧取得リクエストに応答する。
export async function mockGithubFetch(input: string, init?: RequestInit): Promise<Response> {
  await new Promise<void>((resolve) => setTimeout(resolve, 450));
  const url = new URL(input);
  const method = init?.method?.toUpperCase() ?? 'GET';
  if (url.origin !== apiOrigin || url.pathname !== repositoryPath || method !== 'GET') {
    return jsonResponse({
      message: 'Not Found',
      documentation_url: 'https://docs.github.com/rest/apps/installations',
      status: '404',
    }, 404);
  }

  // APIと同じ既定値とページサイズ上限を適用する。
  const page = Number(url.searchParams.get('page') ?? 1);
  const requestedPerPage = Number(url.searchParams.get('per_page') ?? 30);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(requestedPerPage) || requestedPerPage < 1) {
    return jsonResponse({ message: 'Validation Failed', status: '422' }, 422);
  }
  const perPage = Math.min(requestedPerPage, 100);
  const offset = (page - 1) * perPage;
  const total = mockRepositoryResponse.total_count;

  return jsonResponse({
    total_count: total,
    repositories: mockRepositoryResponse.repositories.slice(offset, offset + perPage),
  }, 200, paginationLinks(page, perPage, total));
}

