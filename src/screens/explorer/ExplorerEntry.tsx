import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { statusOf, useChanges } from '@/providers/changes-provider';
import { GithubApiError } from '@/api/github';
import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import type { DirectoryEntry } from '@/api/types';
import { Icon, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';

// ファイル、フォルダー、親階層への移動項目を同じスタイルで表示する。
export default function ExplorerEntry({ entry, selected = false, onRename, onActions, onPress }: { onRename?: () => void; onActions?: () => void; entry?: DirectoryEntry; selected?: boolean; onPress: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const { writable, items, remove, undo, manual, busy } = useChanges();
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
      onLongPress={writable && entry?.type === 'file' && !change?.deleted ? onActions : undefined}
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
      {writable && entry?.type === 'file' && !change?.deleted && (
        <Pressable accessibilityRole="button" accessibilityLabel={messages.files.actions + ' ' + entry.name}
          disabled={busy} onPress={onActions} style={{ minWidth: 38, minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
          <Icon name="more" color={colors.accent} />
        </Pressable>
      )}
    </Pressable>
  );

  // フォルダー、Web デモ、削除予定の行は横スワイプ対象外。
  if (!writable || entry?.type !== 'file' || change?.deleted) return row;
  // スワイプは操作ボタンを出すだけにして、確定にはタップを必要とする。
  return <Swipeable overshootLeft={false} overshootRight={false} leftThreshold={36} rightThreshold={36}
    renderLeftActions={(_, __, actions) => (
      <Pressable accessibilityRole="button" accessibilityLabel={messages.files.rename} disabled={busy}
        style={[styles.swipe, { backgroundColor: '#1768B8' }]} onPress={() => { actions.close(); onRename?.(); }}>
        <Icon name="rename" color="#FFFFFF" size={23} />
      </Pressable>
    )} renderRightActions={(_, __, actions) => (
    <Pressable accessibilityRole="button" accessibilityLabel={t.delete} disabled={busy} style={styles.swipe} onPress={() => {
      actions.close();
      confirmDelete();
    }}>
      <Icon name="trash" color="#FFFFFF" size={23} />
    </Pressable>
  )}>{row}</Swipeable>;
}

// ファイル一覧の各行に適用するスタイル。
const styles = StyleSheet.create({
  swipe: { minWidth: 72, alignItems: 'center', justifyContent: 'center', backgroundColor: '#C72E40' },
  deleted: { textDecorationLine: 'line-through' },
  status: { fontWeight: '700', fontSize: 13 },
  row: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 5 },
  iconWrap: { width: 32, alignItems: 'center' },
  entryName: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '500' },
  size: { fontSize: 12 },
});

