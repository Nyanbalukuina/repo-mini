import { useSettings } from '@/providers/settings-provider';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DirectoryEntry } from '@/api/types';
import { Icon, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';

// 選択されたファイルの名前、パス、サイズと選択解除操作を表示する。
export default function SelectedFile({ entry, onClear }: { entry: DirectoryEntry; onClear: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <View style={[styles.selection, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <FileIcon entry={entry} />
      <View style={styles.selectionText}>
        <Text style={[styles.selectedName, { color: colors.text }]} numberOfLines={1}>{entry.name}</Text>
        <Text style={[styles.selectedPath, { color: colors.muted }]} numberOfLines={1}>{entry.path} · {entry.size} B</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={messages.clearSelection} onPress={onClear} hitSlop={10}>
        <Icon name="close" size={20} />
      </Pressable>
    </View>
  );
}

// 選択されたファイルの情報欄に適用するスタイル。
const styles = StyleSheet.create({
  selection: { marginHorizontal: 20, marginTop: 8, marginBottom: 12, borderWidth: 1, borderRadius: 12, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  selectionText: { flex: 1, minWidth: 0 },
  selectedName: { fontWeight: '600', fontSize: 14 },
  selectedPath: { marginTop: 3, fontSize: 12 },
});

