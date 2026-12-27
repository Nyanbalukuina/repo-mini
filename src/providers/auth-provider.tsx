import { createCommitter } from '@/api/github-commit';
import { createFileSaver, createGithubReader, type GithubReader } from '@/api/github';
import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { account, AuthError, authorize, clientId, renew, type AuthIssue, type Credentials, type Progress } from '@/api/github-auth';

// Web は従来のモック閲覧のみとし、端末の認証情報を扱わない。
const mobile = Platform.OS !== 'web';
const key = 'repomini.github.' + clientId;
type Session = { userId: number; login: string; tokens: Credentials };
type AuthState = {
  login?: string;
  userId?: number;
  commitFiles?: ReturnType<typeof createCommitter>;
  reader?: GithubReader;
  saveFile?: ReturnType<typeof createFileSaver>;
  editing: React.MutableRefObject<boolean>;
  loading: boolean;
  busy: boolean;
  code?: string;
  issue?: AuthIssue;
  start: () => void;
  cancel: () => void;
  logout: () => void;
  progress: Progress;
  resume?: () => void;
};
const AuthContext = createContext<AuthState | null>(null);

// 端末ストレージの例外は通信失敗と区別する。
async function secure<T>(operation: () => Promise<T>) {
  try { return await operation(); }
  catch { throw new AuthError('storage'); }
}

// 保存処理と削除処理を順番に実行し、ログアウト後の書き戻しを防ぐ。
export function AuthProvider({ children }: PropsWithChildren) {
  const cache = useQueryClient();
  const editing = useRef(false);
  const active = useRef<AbortController | null>(null);
  const committing = useRef(false);
  const writes = useRef(Promise.resolve());
  const [session, setSession] = useState<Session>();
  const [loading, setLoading] = useState(mobile && !!clientId);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<Progress>('requesting');
  const [canResume, setCanResume] = useState(false);
  const [code, setCode] = useState<string>();
  const [issue, setIssue] = useState<AuthIssue>();

  // 更新中の通信を停止し、古い処理からの画面更新を無効にする。
  function cancel() {
    if (committing.current) return;
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setCode(undefined);
    setIssue(undefined);
  }

  // 認証情報は常に一組で更新する。
  function persist(tokens?: Credentials) {
    const write = writes.current.then(() => secure(() => tokens
      ? SecureStore.setItemAsync(key, JSON.stringify(tokens))
      : SecureStore.deleteItemAsync(key)));
    writes.current = write.catch(() => undefined);
    return write;
  }

  // 初回ログイン、起動時の復元、復帰時の更新で共通の認証確認を行う。
  async function run(action: 'start' | 'restore' | 'refresh' | 'logout') {
    if (active.current && action !== 'logout') return;
    const controller = new AbortController();
    const { signal } = controller;
    active.current?.abort();
    active.current = controller;
    let savedSession = false;
    setCanResume(false);
    setProgress(action === 'start' ? 'requesting' : 'checking');
    setBusy(true);
    setIssue(undefined);
    try {
      if (action === 'logout') {
        await persist();
        cache.clear();
        setSession(undefined);
        return;
      }
      let tokens: Credentials;
      if (action === 'start') {
        tokens = await authorize(value => { if (!signal.aborted) setCode(value); }, signal,
          step => { if (!signal.aborted) setProgress(step); });
        if (signal.aborted) return;
        // 承認済みのコードを再利用せず、利用者情報の取得失敗時は保存したトークンで再開する。
        setProgress('approved');
        setCode(undefined);
        committing.current = true;
        try { await persist(tokens); } finally { committing.current = false; }
      } else {
        await writes.current;
        const saved = await secure(() => SecureStore.getItemAsync(key));
        if (signal.aborted) return;
        if (!saved) {
          if (action === 'refresh') throw new AuthError('expired');
          return;
        }
        try { tokens = JSON.parse(saved); } catch { throw new AuthError('expired'); }
        if (!tokens || typeof tokens.access !== 'string') throw new AuthError('expired');
        if (tokens.expires && tokens.expires <= Date.now() + 60000) {
          tokens = await renew(tokens, signal);
          if (signal.aborted) return;
          await persist(tokens);
        }
      }
      if (signal.aborted) return;
      savedSession = true;
      const identity = await account(tokens, signal);
      if (!signal.aborted) setSession({ ...identity, tokens });
    } catch (error) {
      if (signal.aborted) return;
      let reason: AuthIssue = error instanceof AuthError ? error.issue : 'network';
      if (savedSession && reason === 'network') reason = 'profile';
      if (reason === 'expired' && (savedSession || action !== 'start')) {
        try { await persist(); } catch { reason = 'storage'; }
      }
      if (signal.aborted) return;
      // 編集中の再認証失敗では本文を残し、再ログイン前にコピーできるようにする。
      if (action !== 'logout' && !editing.current) {
        cache.clear();
        setSession(undefined);
      }
      setCanResume(savedSession && reason !== 'expired' && reason !== 'storage');
      setIssue(reason);
    } finally {
      if (!signal.aborted) {
        active.current = null;
        setLoading(false);
        setCode(undefined);
        setBusy(false);
      }
    }
  }

  // 起動時に端末の資格情報を復元する。
  useEffect(() => {
    if (mobile && clientId) void run('restore');
    return () => { active.current?.abort(); active.current = null; };
  }, []);

  // バックグラウンドでタイマーが停止しても復帰時に期限を再確認する。
  useEffect(() => {
    const expires = session?.tokens.expires;
    if (!expires) return;
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      clearTimeout(timer);
      const delay = expires! - Date.now() - 60000;
      if (delay <= 0) void run('refresh');
      else timer = setTimeout(check, Math.min(delay, 2147483647));
    }
    check();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    return () => { clearTimeout(timer); listener.remove(); };
  }, [session]);

  // 失効時は保存済みの資格情報を再確認し、更新中の認証処理との重複を防ぐ。
  const reader = mobile ? createGithubReader(session?.tokens.access ?? '', () => {
    if (!active.current) void run('restore');
  }) : undefined;

  // モバイルの認証済みセッションだけにファイル保存を許可する。
  const saveFile = mobile && session ? createFileSaver(session.tokens.access) : undefined;
  return <AuthContext.Provider value={{
    userId: session?.userId, commitFiles: mobile && session ? createCommitter(session.tokens.access) : undefined,
    reader, saveFile, editing, login: session?.login, loading, busy, code, issue, cancel,
    progress, resume: canResume ? () => void run('restore') : undefined,
    start: () => void run('start'), logout: () => void run('logout'),
  }}>{children}</AuthContext.Provider>;
}

// 認証状態はルートと設定画面で共有する。
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider missing');
  return auth;
}
