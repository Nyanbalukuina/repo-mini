import { GithubApiError, transport } from './github';
import { isLocalFolder, parentOf } from './file-actions';
import type { PendingChange, Repository } from './types';

type TreeItem = { path: string; mode: string; type: string; sha: string };

// 競合ファイルのパスは画面でのみ使用する。
export class CommitConflict extends GithubApiError {
  constructor(readonly path: string) { super('Conflict', 409, 'batchConflict'); }
}

// ブランチの最新コミットを親にし、最後の参照更新だけで全変更を公開する。
export function createCommitter(access: string) {
  return async (repo: Repository, changes: PendingChange[], message: string, signal: AbortSignal) => {
    if (!repo.writable) throw new GithubApiError('Read only', 403, 'forbidden');
    if (!changes.length || !message.trim()) throw new GithubApiError('Empty commit', 422, 'saveFailed');
    const root = 'https://api.github.com/repos/' + repo.id.split('/').map(encodeURIComponent).join('/') + '/git/';
    const branch = repo.default_branch.split('/').map(encodeURIComponent).join('/');

    // Git オブジェクトの作成は自動再試行せず、失敗時もローカル変更を維持する。
    async function send(path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', body?: object) {
      const request = transport(access, undefined, method)(signal);
      const response = await request(root + path, {
        headers: { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!response.ok) {
        const conflict = response.status === 409 || (method === 'PATCH' && response.status === 422);
        throw new GithubApiError('Git request failed', response.status, conflict ? 'batchConflict' : 'saveFailed');
      }
      const result = await response.json();
      if (!result) throw new GithubApiError('Invalid Git response', 502, 'saveUnknown');
      return result;
    }

    // 同じディレクトリのツリーは一度だけ取得し、無関係なフォルダーには入らない。
    const ref = await send('ref/heads/' + branch);
    const parent = ref.object?.sha;
    if (!parent) throw new GithubApiError('Missing head', 422, 'saveFailed');
    const base = (await send('commits/' + parent)).tree?.sha;
    if (!base) throw new GithubApiError('Missing tree', 422, 'saveFailed');
    const directories = new Map<string, TreeItem[]>();
    async function lookup(path: string) {
      const parts = path.split('/');
      let sha = base;
      for (const [index, name] of parts.entries()) {
        let items = directories.get(sha);
        if (!items) {
          const result = await send('trees/' + sha);
          if (result.truncated || !Array.isArray(result.tree)) throw new GithubApiError('Incomplete tree', 422, 'invalidContents');
          items = result.tree as TreeItem[];
          directories.set(sha, items);
        }
        const item = items.find(child => child.path === name);
        if (index === parts.length - 1) return item;
        // 新規フォルダーの配下だけは親ツリーが存在しなくても作成できる。
        if (!item && isLocalFolder(changes, parts.slice(0, index + 1).join('/'))) return undefined;
        if (item?.type !== 'tree') throw new CommitConflict(path);
        sha = item.sha;
      }
    }

    // 新規は未存在、更新・削除は元の SHA と一致する通常ファイルだけを許可する。
    const tree = [];
    for (const { entry, deleted, text, source, folderMarker } of changes) {
      if (folderMarker && await lookup(parentOf(entry.path))) throw new CommitConflict(parentOf(entry.path));
      const previous = await lookup(source?.path ?? entry.path);
      // 移動は削除と追加を一つのツリーにまとめ、未編集ならバイナリも元の blob を使う。
      if (source && !deleted && await lookup(entry.path)) throw new CommitConflict(entry.path);
      if (entry.sha ? previous?.sha !== entry.sha : !!previous) throw new CommitConflict(entry.path);
      if (previous && (previous.type !== 'blob' || !['100644', '100755'].includes(previous.mode))) throw new CommitConflict(entry.path);
      if (source) {
        if (!previous || previous.sha !== source.sha) throw new CommitConflict(source.path);
        tree.push({ path: source.path, mode: previous.mode, type: 'blob', sha: null });
        if (!deleted) tree.push({ path: entry.path, mode: previous.mode, type: 'blob',
          ...(text === undefined ? { sha: previous.sha } : { content: text }) });
        continue;
      }
      if (deleted ? !previous : typeof text !== 'string') throw new CommitConflict(entry.path);
      tree.push({ path: entry.path, mode: previous?.mode ?? '100644', type: 'blob', ...(deleted ? { sha: null } : { content: text }) });
    }

    // 競合確認後にブランチが進んだ場合も強制更新しない。
    const next = await send('trees', 'POST', { base_tree: base, tree });
    if (!next.sha) throw new GithubApiError('Missing tree', 502, 'saveFailed');
    if (next.sha === base) return;
    const commit = await send('commits', 'POST', { message: message.trim(), tree: next.sha, parents: [parent] });
    if (!commit.sha) throw new GithubApiError('Missing commit', 502, 'saveFailed');
    const updated = await send('refs/heads/' + branch, 'PATCH', { sha: commit.sha, force: false });
    if (updated.object?.sha !== commit.sha) throw new GithubApiError('Unconfirmed update', 502, 'saveUnknown');
  };
}
