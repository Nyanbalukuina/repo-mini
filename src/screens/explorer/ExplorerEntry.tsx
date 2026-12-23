import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { Pressable, StyleSheet, View } from 'react-native';
import type { DirectoryEntry } from '@/api/types';
import { Icon, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';

// ファイル、フォルダー、親階層への移動項目を同じスタイルで表示する。
export default function ExplorerEntry({ entry, selected = false, onPress }: { entry?: DirectoryEntry; selected?: boolean; onPress: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={!entry ? messages.parentFolder : entry.type === 'dir' ? messages.openFolder(entry.name) : messages.selectFile(entry.name)}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, backgroundColor: selected ? colors.selected : pressed ? colors.raised : colors.background }]}
    >
      <View style={styles.iconWrap}><FileIcon entry={entry} /></View>
      <UiText numberOfLines={1} style={[styles.entryName, { color: selected ? colors.accent : colors.text }]}>{entry?.name ?? '..'}</UiText>
      {entry?.type !== 'file' ? (
        <Icon name={entry ? 'forward' : 'back'} size={18} color={colors.subtle} />
      ) : (
        <UiText style={[styles.size, { color: colors.subtle }]}>{entry.size < 1024 ? entry.size + ' B' : (entry.size / 1024).toFixed(1) + ' KB'}</UiText>
      )}
    </Pressable>
  );
}

// ファイル一覧の各行に適用するスタイル。
const styles = StyleSheet.create({
  row: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 5 },
  iconWrap: { width: 32, alignItems: 'center' },
  entryName: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '500' },
  size: { fontSize: 12 },
});

