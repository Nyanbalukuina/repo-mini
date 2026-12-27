import { AppState } from 'react-native';

// GitHub App の公開 ID だけをアプリに含める。
export const clientId = process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID?.trim() ?? '';
export const verificationUrl = 'https://github.com/login/device';
export type Credentials = {
  access: string;
  expires?: number;
  refresh?: string;
  refreshExpires?: number;
};
export type AuthIssue = 'expired' | 'denied' | 'configuration' | 'network' | 'storage' | 'forbidden' | 'rateLimit' | 'profile' | 'timeout';
export type Progress = 'requesting' | 'waiting' | 'checking' | 'reconnecting' | 'approved';

// サーバーの応答本文や認証情報を例外に含めない。
export class AuthError extends Error {
  constructor(readonly issue: AuthIssue) { super(issue); }
}

// 通信の中断とタイムアウトを個々のリクエストに反映する。
async function request(url: string, init: RequestInit, signal: AbortSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal.aborted) throw new AuthError('network');
  signal.addEventListener('abort', abort);
  const timer = setTimeout(abort, 20000);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (response.status === 401) throw new AuthError('expired');
    if (response.status === 429 || response.headers?.get('x-ratelimit-remaining') === '0' && !response.ok) {
      throw new AuthError('rateLimit');
    }
    if (response.status === 403) throw new AuthError('forbidden');
    if (!response.ok && response.status !== 400) throw new AuthError('network');
    return await response.json() as Record<string, unknown>;
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError(controller.signal.aborted ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

// Device Flow とトークン更新で共通のフォームを送信する。
function post(path: string, fields: Record<string, string>, signal: AbortSignal) {
  return request('https://github.com/login/' + path, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...fields }).toString(),
  }, signal);
}

// 期限のないトークンと期限付きトークンの両方を扱う。
function credentials(data: Record<string, unknown>): Credentials {
  if (data.error === 'access_denied') throw new AuthError('denied');
  if (['expired_token', 'bad_refresh_token', 'invalid_grant', 'incorrect_device_code'].includes(String(data.error))) {
    throw new AuthError('expired');
  }
  if (data.error) throw new AuthError('configuration');
  if (typeof data.access_token !== 'string' || !data.access_token) throw new AuthError('network');
  return {
    access: data.access_token,
    expires: typeof data.expires_in === 'number' ? Date.now() + data.expires_in * 1000 : undefined,
    refresh: typeof data.refresh_token === 'string' ? data.refresh_token : undefined,
    refreshExpires: typeof data.refresh_token_expires_in === 'number' ? Date.now() + data.refresh_token_expires_in * 1000 : undefined,
  };
}

// 復帰時は実時刻で残り時間を計算し、バックグラウンドでは新たな通信を始めない。
function waitUntilActive(next: number, deadline: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listener = AppState.addEventListener('change', check);
    function finish(issue?: AuthIssue) {
      clearTimeout(timer);
      listener.remove();
      signal.removeEventListener('abort', cancel);
      if (issue) reject(new AuthError(issue));
      else resolve();
    }
    function cancel() { finish('network'); }
    function check(state = AppState.currentState) {
      clearTimeout(timer);
      const now = Date.now();
      if (signal.aborted) return cancel();
      if (now >= deadline) return finish('expired');
      const active = !state || state === 'active';
      if (active && now >= next) return finish();
      timer = setTimeout(check, (active ? Math.min(next, deadline) : deadline) - now);
    }
    signal.addEventListener('abort', cancel);
    check();
  });
}

// 承認待ちの通信だけを再試行し、同じ認証コードと GitHub の指定間隔を維持する。
export async function authorize(showCode: (code: string) => void, signal: AbortSignal, report: (step: Progress) => void) {
  const data = await post('device/code', {}, signal);
  if (typeof data.device_code !== 'string' || typeof data.user_code !== 'string' || typeof data.expires_in !== 'number') {
    throw new AuthError('configuration');
  }
  const deadline = Date.now() + data.expires_in * 1000;
  let interval = typeof data.interval === 'number' ? Math.max(1, data.interval) : 5;
  let failures = 0;
  showCode(data.user_code);
  while (!signal.aborted) {
    report(failures ? 'reconnecting' : 'waiting');
    await waitUntilActive(Date.now() + interval * 1000, deadline, signal);
    report('checking');
    let result: Record<string, unknown>;
    try {
      result = await post('oauth/access_token', {
        device_code: data.device_code, grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      }, signal);
      failures = 0;
    } catch (error) {
      if (signal.aborted || !(error instanceof AuthError) || !['network', 'timeout'].includes(error.issue) || ++failures > 3) throw error;
      continue;
    }
    if (result.error === 'authorization_pending') continue;
    if (result.error !== 'slow_down') return credentials(result);
    interval = Math.max(interval + 5, typeof result.interval === 'number' ? result.interval : 0);
  }
  throw new AuthError('expired');
}

// 更新後は新しいリフレッシュトークンもまとめて保存する。
export async function renew(tokens: Credentials, signal: AbortSignal) {
  if (!tokens.refresh || (tokens.refreshExpires && tokens.refreshExpires <= Date.now())) throw new AuthError('expired');
  return credentials(await post('oauth/access_token', { grant_type: 'refresh_token', refresh_token: tokens.refresh }, signal));
}

// 表示名と端末内の変更を分離するための不変の利用者 ID を取得する。
export async function account(tokens: Credentials, signal: AbortSignal) {
  const user = await request('https://api.github.com/user', {
    headers: { 'User-Agent': 'RepoMini', Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + tokens.access },
  }, signal);
  if (typeof user.login !== 'string' || !user.login) throw new AuthError('network');
  if (typeof user.id !== 'number') throw new AuthError('network');
  return { login: user.login, userId: user.id };
}
