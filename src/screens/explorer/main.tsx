import { ChangesProvider } from '@/providers/changes-provider';
import ChangeBar from './ChangeBar';
import { useAuth } from '@/providers/auth-provider';
import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useDirectory, useRepositories } from '@/api/github-queries';
import type { DirectoryEntry, Repository } from '@/api/types';
import { BrowserPage, useBrowserTheme } from '@/components/browser-ui';
import AppHeader from '@/components/AppHeader';
import { QueryFeedback } from '@/components/query-feedback';
import ExplorerHeader from './ExplorerHeader';
import ExplorerList from './ExplorerList';
import SelectedFile from './SelectedFile';

interface ExplorerMainProps {
  repositoryId?: string;
  path: string;
  onChangePath: (path: string) => void;
  onExit: () => void;
  onReturnToList: () => void;
  onOpenSettings: () => void;
}

// エクスプローラー画面の取得状態、階層移動、ファイル選択を管理する。
export default function ExplorerMain({ repositoryId, path, onChangePath, onExit, onReturnToList, onOpenSettings }: ExplorerMainProps) {
  const { saveFile, userId, editing } = useAuth();
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const repositoryQuery = useRepositories();
  // 一覧の再取得で既定ブランチが変わっても、編集中の保存先を変更しない。
  const [opened, setOpened] = useState<Repository | null>(null);
  const current = repositoryQuery.data?.repositories.find(repo => repo.id === repositoryId);
  // 権限解除時も入力中の下書きだけはコピー・破棄できる状態で残す。
  const revoked = !!opened && current?.githubId !== opened.githubId;
  const repository = opened && (!revoked || editing.current)
    ? { ...opened, writable: !revoked && !!current?.writable }
    : revoked ? undefined : current;
  const writable = !!saveFile && repository?.writable;
  const directoryQuery = useDirectory(revoked ? '' : repositoryId ?? '', repository?.default_branch ?? '', path);
  const [selectedFile, setSelectedFile] = useState<DirectoryEntry | null>(null);
  const segments = path ? path.split('/') : [];

  // 現在のフォルダーの一覧を取得する。
  const entries = directoryQuery.data ?? [];

  // 階層の変更時はファイル選択を初期化する。
  function openDirectory(nextPath: string) {
    setOpened(null);
    setSelectedFile(null);
    onChangePath(nextPath);
  }

  // 親階層へ戻り、ルートの場合は一覧画面へ戻る。
  function goBack() {
    if (segments.length > 0) openDirectory(segments.slice(0, -1).join('/'));
    else onExit();
  }

  // ディレクトリの移動とファイル選択を振り分ける。
  function selectEntry(entry: DirectoryEntry) {
    if (!repository) return;
    if (entry.type === 'dir') openDirectory(entry.path);
    else {
      setSelectedFile(entry);
      setOpened(repository);
    }
  }

  // ディープリンクなどで一覧が未取得の場合も読み込み・エラーを案内する。
  if (!repository) {
    return (
      <BrowserPage>
        <AppHeader onOpenSettings={onOpenSettings} />
        <Pressable accessibilityRole="button" onPress={onReturnToList} style={styles.missing}>
          <UiText style={{ color: colors.accent }}>{messages.returnToRepositories}</UiText>
        </Pressable>
        <QueryFeedback pending={repositoryQuery.isPending} error={repositoryQuery.error} onRetry={() => { void repositoryQuery.refetch(); }} />
        {repositoryQuery.isSuccess && <UiText style={[styles.empty, { color: colors.muted }]}>{messages.repositoryNotFound}</UiText>}
      </BrowserPage>
    );
  }

  return (
    <BrowserPage>
      <AppHeader onOpenSettings={onOpenSettings} />
      <ChangesProvider key={JSON.stringify([userId, repository.githubId, repository.default_branch])} repository={repository}>
        <ExplorerHeader onCreate={writable ? () => {
          setSelectedFile(null);
          setOpened(repository);
        } : undefined} repository={repository} segments={segments} entries={directoryQuery.data} fetching={directoryQuery.isFetching} onRefresh={() => { void directoryQuery.refetch(); }} onOpenDirectory={openDirectory} onBack={goBack} />
        {writable && <ChangeBar repository={repository} />}
        <ExplorerList
          folder={path}
          entries={entries}
          selectedPath={opened ? selectedFile?.path : undefined}
          pending={directoryQuery.isPending}
          error={directoryQuery.error}
          showEmpty={directoryQuery.isSuccess}
          onOpenParent={segments.length > 0 ? goBack : undefined}
          onSelectEntry={selectEntry}
          onRefresh={() => { void directoryQuery.refetch(); }}
        />
        {opened && <SelectedFile revoked={revoked} repositoryId={repository.id} branch={repository.default_branch} folder={path}
          entry={selectedFile} onSaved={setSelectedFile} onClose={() => setOpened(null)} />}
      </ChangesProvider>
    </BrowserPage>
  );
}

// リポジトリを取得できない場合の表示スタイル。
const styles = StyleSheet.create({
  missing: { padding: 24 },
  empty: { marginTop: 40, textAlign: 'center', fontSize: 13 },
});

