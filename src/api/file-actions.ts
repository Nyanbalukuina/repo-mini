import { GithubApiError, validFilename } from './github';
import type { DirectoryEntry, PendingChange } from './types';

// リポジトリのルートを空文字で表す。
export const parentOf = (path: string) => path.split('/').slice(0, -1).join('/');
export const joinPath = (folder: string, name: string) => folder ? folder + '/' + name : name;
export const isLocalFolder = (items: PendingChange[], path: string) =>
  items.some(item => item.folderMarker && parentOf(item.entry.path) === path);

// 変更前の行を隠し、端末内だけにあるフォルダーとファイルを一覧へ反映する。
export function directoryRows(entries: DirectoryEntry[], items: PendingChange[], folder: string) {
  const rows = new Map(entries.map(entry => [entry.path, entry]));
  for (const { entry, source, folderMarker } of items) {
    if (source) rows.delete(source.path);
    if (folderMarker) {
      const path = parentOf(entry.path);
      if (parentOf(path) === folder) rows.set(path, { path, name: path.split('/').pop()!, type: 'dir', size: 0, sha: '' });
    } else if (parentOf(entry.path) === folder) rows.set(entry.path, entry);
  }
  return [...rows.values()].sort((a, b) => Number(b.type === 'dir') - Number(a.type === 'dir') || a.name.localeCompare(b.name));
}

// 元のパスは取り消し用に予約し、同名ファイルやフォルダーへの上書きを防ぐ。
export function checkTarget(folder: string, name: string, entries: DirectoryEntry[], items: PendingChange[], original?: DirectoryEntry) {
  if (!validFilename(name) || name.toLowerCase() === '.git') throw new GithubApiError('Invalid name', 400, 'invalidName');
  const path = joinPath(folder, name);
  const back = original && items.some(i => i.entry.path === original.path && i.source?.path === path);
  if (!back && (entries.some(e => e.path === path) || items.some(i =>
    i.entry.path === path || i.source?.path === path || i.entry.path.startsWith(path + '/')))) {
    throw new GithubApiError('Duplicate', 422, 'duplicate');
  }
  return path;
}

// 再移動しても最初の SHA と編集済み本文を保持し、元の場所へ戻しただけなら変更を消す。
export function planAction(items: PendingChange[], folder: string, name: string, entries: DirectoryEntry[], original?: DirectoryEntry) {
  const path = checkTarget(folder, name, entries, items, original);
  if (!original) {
    const entry: DirectoryEntry = { path: path + '/.gitkeep', name: '.gitkeep', type: 'file', sha: '', size: 0 };
    return [...items, { entry, folderMarker: true, text: '', deleted: false }];
  }
  const prior = items.find(i => i.entry.path === original.path);
  const rest = items.filter(i => i !== prior);
  const source = prior?.source ?? (original.sha ? original : undefined);
  const entry = { ...original, path, name };
  if (source?.path === path && prior?.text === undefined) return rest;
  return [...rest, { entry, source: source?.path === path ? undefined : source, text: prior?.text, deleted: false }];
}
