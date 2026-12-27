import { useChanges } from '@/providers/changes-provider';
import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { ScrollView, StyleSheet } from 'react-native';
import type { DirectoryEntry } from '@/api/types';
import { useBrowserTheme } from '@/components/browser-ui';
import { QueryFeedback } from '@/components/query-feedback';
import ExplorerEntry from './ExplorerEntry';

interface ExplorerListProps {
  folder: string;
  entries: DirectoryEntry[];
  selectedPath?: string;
  pending: boolean;
  error: Error | null;
  showEmpty: boolean;
  onOpenParent?: () => void;
  onSelectEntry: (entry: DirectoryEntry) => void;
  onRefresh: () => void;
}

// 現在のフォルダーの一覧と取得状態を表示する。
export default function ExplorerList({ folder, entries, selectedPath, pending, error, showEmpty, onOpenParent, onSelectEntry, onRefresh }: ExplorerListProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  // フォルダー直下だけに追加・変更・削除予定を重ねる。
  const { items } = useChanges();
  const rows = new Map(entries.map(entry => [entry.path, entry]));
  for (const { entry } of items) {
    if (entry.path.split('/').slice(0, -1).join('/') === folder) rows.set(entry.path, entry);
  }
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.rows} keyboardShouldPersistTaps="handled">
      {onOpenParent && <ExplorerEntry onPress={onOpenParent} />}
      <QueryFeedback pending={pending} error={error} onRetry={onRefresh} />
      {[...rows.values()].map((entry) => (
        <ExplorerEntry key={entry.path} entry={entry} selected={entry.path === selectedPath} onPress={() => onSelectEntry(entry)} />
      ))}
      {showEmpty && rows.size === 0 && (
        <UiText style={[styles.empty, { color: colors.muted }]}>{messages.noFiles}</UiText>
      )}
    </ScrollView>
  );
}

// 一覧のスクロール領域と空の状態のスタイル。
const styles = StyleSheet.create({
  scroll: { flex: 1 },
  rows: { paddingHorizontal: 20, paddingBottom: 20 },
  empty: { marginTop: 40, textAlign: 'center', fontSize: 13 },
});

