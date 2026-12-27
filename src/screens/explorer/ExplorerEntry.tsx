import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useAuth } from '@/providers/auth-provider';
import { statusOf, useChanges } from '@/providers/changes-provider';
import { GithubApiError } from '@/api/github';
import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import type { DirectoryEntry } from '@/api/types';
import { Icon, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';

// ファイル、フォルダー、親階層への移動項目を同じスタイルで表示する。
export default function ExplorerEntry({ entry, selected = false, onPress }: { entry?: DirectoryEntry; selected?: boolean; onPress: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const { saveFile } = useAuth();
  const { items, remove, undo, manual, busy } = useChanges();
  const change = items.find(item => item.entry.path === entry?.path);
  const t = messages.changes;

  // スワイプだけでは削除せず、即時コミットと端末内の取り消しを区別して確認する。
  function confirmDelete() {
    if (!entry || busy) return;
    const detail = !manual ? t.immediate : !entry.sha ? t.cancelAdd : t.schedule;
    Alert.alert(entry.name, detail, [
      { text: messages.auth.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: () => { void remove(entry).catch(showError); } },
    ]);
  }
  function showError(error: unknown) {
    const code = error instanceof GithubApiError ? error.code : undefined;
    Alert.alert(code ? messages.errors[code] : messages.errors.saveFailed);
  }

  // 削除予定の行はタップで元に戻せるようにする。
  const row = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={!entry ? messages.parentFolder : entry.type === 'dir' ? messages.openFolder(entry.name) : messages.selectFile(entry.name)}
      accessibilityState={{ selected }}
      disabled={busy}
      onPress={change?.deleted ? () => { void undo(change).catch(showError); } : onPress}
      onLongPress={saveFile && entry?.type === 'file' && !change?.deleted ? confirmDelete : undefined}
      style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, backgroundColor: selected ? colors.selected : pressed ? colors.raised : colors.background }]}
    >
      <View style={styles.iconWrap}><FileIcon entry={entry} /></View>
      <UiText numberOfLines={1} style={[styles.entryName, change?.deleted && styles.deleted, { color: selected ? colors.accent : colors.text }]}>{entry?.name ?? '..'}</UiText>
      {change && <UiText style={[styles.status, { color: change.deleted ? '#DE4855' : entry?.sha ? '#C57A0D' : '#20965B' }]}>{statusOf(change)}</UiText>}
      {change?.deleted ? <UiText style={{ color: colors.accent }}>{t.restore}</UiText> : entry?.type !== 'file' ? (
        <Icon name={entry ? 'forward' : 'back'} size={18} color={colors.subtle} />
      ) : (
        <UiText style={[styles.size, { color: colors.subtle }]}>{entry.size < 1024 ? entry.size + ' B' : (entry.size / 1024).toFixed(1) + ' KB'}</UiText>
      )}
    </Pressable>
  );

  // フォルダー、Web デモ、削除予定の行は横スワイプ対象外。
  if (!saveFile || entry?.type !== 'file' || change?.deleted) return row;
  return <Swipeable overshootRight={false} rightThreshold={38} renderRightActions={(_, __, actions) => (
    <Pressable accessibilityRole="button" disabled={busy} style={styles.delete} onPress={() => {
      actions.close();
      confirmDelete();
    }}>
      <UiText style={styles.deleteLabel}>{t.delete}</UiText>
    </Pressable>
  )}>{row}</Swipeable>;
}

// ファイル一覧の各行に適用するスタイル。
const styles = StyleSheet.create({
  delete: { minWidth: 82, alignItems: 'center', justifyContent: 'center', backgroundColor: '#C72E40' },
  deleteLabel: { fontWeight: '700', color: '#FFF' },
  deleted: { textDecorationLine: 'line-through' },
  status: { fontWeight: '700', fontSize: 13 },
  row: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 5 },
  iconWrap: { width: 32, alignItems: 'center' },
  entryName: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '500' },
  size: { fontSize: 12 },
});

