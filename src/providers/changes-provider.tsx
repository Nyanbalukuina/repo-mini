import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Button, View } from 'react-native';
import { readChanges, writeChanges } from '@/api/change-storage';
import { checkTarget, parentOf, planAction } from '@/api/file-actions';
import { GithubApiError, type FileChange } from '@/api/github';
import type { DirectoryEntry, PendingChange, Repository } from '@/api/types';
import UiText from '@/components/UiText';
import { useAuth } from './auth-provider';
import { useSettings } from './settings-provider';

// 変更一覧は表示中の階層にかかわらずリポジトリ・ブランチ単位で共有する。
interface Changes {
  writable: boolean;
  items: PendingChange[];
  manual: boolean;
  busy: boolean;
  organize: (folder: string, name: string, entries: DirectoryEntry[], original?: DirectoryEntry) => Promise<void>;
  stage: (change: FileChange, entries: DirectoryEntry[]) => Promise<DirectoryEntry>;
  remove: (entry: DirectoryEntry) => Promise<void>;
  undo: (item: PendingChange) => Promise<void>;
  publish: (message: string) => Promise<void>;
}
const Context = createContext<Changes | null>(null);
export function useChanges() {
  const context = useContext(Context);
  if (!context) throw new Error('Missing changes provider');
  return context;
}

// 元の SHA がない項目は新規作成。編集後の削除を戻す場合は編集済みの状態へ戻す。
export function statusOf(item: PendingChange) {
  return item.deleted ? 'D' : item.source ? 'R' : item.entry.sha ? 'M' : 'A';
}

// リポジトリを切り替える際は前の保存内容を混在させない。
export function ChangesProvider({ repository, children }: PropsWithChildren<{ repository: Repository }>) {
  const { userId, commitFiles, login } = useAuth();
  const { autoCommit, messages } = useSettings();
  const cache = useQueryClient();
  const scope = JSON.stringify(['repomini.changes.v1', userId, repository.githubId, repository.default_branch]);
  const [items, setItems] = useState<PendingChange[]>([]);
  const [loading, setLoading] = useState(!!userId);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef<AbortController | null>(null);
  const manual = !autoCommit || items.length > 0;

  // 復元が完了するまで編集操作を受け付けない。
  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    readChanges(scope, userId).then(saved => {
      if (active) { setItems(saved); setFailed(false); }
    }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; lock.current?.abort(); };
  }, [scope, userId, attempt]);

  // 保存・取り消し・送信を直列化して二重操作を防止する。
  async function run<T>(work: (signal: AbortSignal) => Promise<T>) {
    // 確認ダイアログを開いた後の権限変更も反映する。
    const latest = cache.getQueryData<{ repositories: Repository[] }>(['github', login, 'repositories']);
    if (!repository.writable || !latest?.repositories.some(repo => repo.githubId === repository.githubId && repo.writable)) throw new GithubApiError('Read only', 403, 'forbidden');
    if (lock.current || !userId) throw new GithubApiError('Busy', 0, 'saveFailed');
    const controller = new AbortController();
    lock.current = controller;
    setBusy(true);
    try { return await work(controller.signal); }
    finally { lock.current = null; setBusy(false); }
  }
  async function replace(next: PendingChange[]) {
    await writeChanges(scope, userId!, next);
    setItems(next);
  }

  // 同じファイルの再編集でも最初の SHA を維持し、同名の新規作成を拒否する。
  function stage({ name, text, original, folder }: FileChange, entries: DirectoryEntry[]) {
    return run(async () => {
      const path = original?.path ?? (folder ? folder + '/' + name : name);
      if (!original) checkTarget(folder, name, entries, items);
      const source = items.find(item => item.entry.path === path)?.source;
      const entry: DirectoryEntry = { name, path, type: 'file', sha: original?.sha ?? '', size: new TextEncoder().encode(text).length };
      await replace([...items.filter(item => item.entry.path !== path), { entry, source, text, deleted: false }]);
      return entry;
    });
  }

  // 反映成功後だけ一覧・本文のキャッシュを更新し、端末側の変更を消す。
  async function send(batch: PendingChange[], message: string, signal: AbortSignal) {
    if (!commitFiles) throw new GithubApiError('No session', 401, 'unauthorized');
    await commitFiles(repository, batch, message, signal);
    void cache.invalidateQueries({ queryKey: ['github', login, 'directory', repository.id, repository.default_branch] });
    void cache.invalidateQueries({ queryKey: ['github', login, 'repositories'] });
    if (manual) {
      try { await replace([]); }
      catch { throw new GithubApiError('Cleanup failed', 0, 'cleanup'); }
    }
  }

  // 自動コミットでも移動元と移動先は同時に反映する。
  function organize(folder: string, name: string, entries: DirectoryEntry[], original?: DirectoryEntry) {
    return run(async signal => {
      const next = planAction(items, folder, name, entries, original);
      if (manual) return replace(next);
      const target = next[0].entry.path;
      await send(next, original ? 'Move ' + original.path + ' to ' + target : 'Create ' + target, signal);
    });
  }

  // 未送信の追加を削除した場合は、GitHub に削除を要求せず追加自体を取り消す。
  function remove(entry: DirectoryEntry) {
    return run(async signal => {
      const previous = items.find(item => item.entry.path === entry.path);
      const deleted = { entry, source: previous?.source, text: previous?.text, deleted: true };
      if (!manual) return send([deleted], 'Delete ' + entry.path, signal);
      const rest = items.filter(item => item.entry.path !== entry.path);
      await replace(entry.sha ? [...rest, deleted] : rest);
    });
  }
  function undo(item: PendingChange) {
    return run(async () => {
      const rest = items.filter(row => row.entry.path !== item.entry.path);
      if (item.folderMarker && rest.some(row => row.entry.path.startsWith(parentOf(item.entry.path) + '/'))) {
        throw new GithubApiError('Folder in use', 409, 'folderInUse');
      }
      if (item.deleted && (item.source || item.text !== undefined)) rest.push({ ...item, deleted: false });
      await replace(rest);
    });
  }

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (failed) return <View style={{ padding: 24 }}>
    <UiText>{messages.errors.localStorage}</UiText>
    <Button title={messages.returnToRepositories} onPress={() => router.replace('/')} />
    <Button title={messages.retry} onPress={() => setAttempt(value => value + 1)} />
  </View>;
  return <Context.Provider value={{ writable: repository.writable, items: repository.writable ? items : [], busy, manual, organize, stage, remove, undo,
    publish: message => run(signal => send(items, message, signal)),
  }}>{children}</Context.Provider>;
}
