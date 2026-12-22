import { useSettings } from '@/providers/settings-provider';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DirectoryEntry } from '@/api/types';
import { useBrowserTheme } from '@/components/browser-ui';
import { QueryFeedback, RefreshButton } from '@/components/query-feedback';
import ExplorerEntry from './ExplorerEntry';

interface ExplorerListProps {
  entries: DirectoryEntry[];
  selectedPath?: string;
  hasData: boolean;
  pending: boolean;
  fetching: boolean;
  error: Error | null;
  showEmpty: boolean;
  onSelectEntry: (entry: DirectoryEntry) => void;
  onRefresh: () => void;
}

// 現在のフォルダーの一覧、取得状態、更新操作を表示する。
export default function ExplorerList({ entries, selectedPath, hasData, pending, fetching, error, showEmpty, onSelectEntry, onRefresh }: ExplorerListProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <>
      <View style={[styles.listHeading, { borderTopColor: colors.line, borderBottomColor: colors.line, backgroundColor: colors.surface }]}>
        <Text style={[styles.column, { color: colors.muted }]}>{messages.name}</Text>
        <View style={styles.listActions}>
          {hasData && <Text style={[styles.column, { color: colors.subtle }]}>{messages.itemCount(entries.length)}</Text>}
          <RefreshButton fetching={fetching} onPress={onRefresh} />
        </View>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.rows} keyboardShouldPersistTaps="handled">
        <QueryFeedback pending={pending} error={error} onRetry={onRefresh} />
        {entries.map((entry) => (
          <ExplorerEntry key={entry.path} entry={entry} selected={entry.path === selectedPath} onPress={() => onSelectEntry(entry)} />
        ))}
        {showEmpty && entries.length === 0 && (
          <Text style={[styles.empty, { color: colors.muted }]}>{messages.noFiles}</Text>
        )}
      </ScrollView>
    </>
  );
}

// 一覧の見出し、スクロール領域、空の状態のスタイル。
const styles = StyleSheet.create({
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1 },
  listActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  column: { fontSize: 12, fontWeight: '600' },
  scroll: { flex: 1 },
  rows: { paddingHorizontal: 20, paddingBottom: 20 },
  empty: { marginTop: 40, textAlign: 'center', fontSize: 13 },
});

