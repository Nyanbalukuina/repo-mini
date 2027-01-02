import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GithubApiError } from '@/api/github';
import { CommitConflict } from '@/api/github-commit';
import type { PendingChange, Repository } from '@/api/types';
import { BrowserPage, IconButton, useBrowserTheme } from '@/components/browser-ui';
import UiText from '@/components/UiText';
import { statusOf, useChanges } from '@/providers/changes-provider';
import { useSettings } from '@/providers/settings-provider';

// フォルダーをまたいだ変更全体を確認し、利用者が指定したメッセージで反映する。
export default function ChangeBar({ repository }: { repository: Repository }) {
  const { items, busy, publish, undo } = useChanges();
  const { messages } = useSettings();
  const { colors } = useBrowserTheme();
  const t = messages.changes;
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const disabled = busy || !message.trim() || !items.length;

  // 送信結果が不明な場合は自動再送しない。
  async function submit() {
    if (disabled) return;
    setError('');
    try {
      await publish(message);
      setMessage('');
      setOpen(false);
      Alert.alert(t.success);
    } catch (reason) {
      const code = reason instanceof GithubApiError ? reason.code : undefined;
      const label = !code || code === 'network' ? messages.errors.saveUnknown : messages.errors[code];
      setError(reason instanceof CommitConflict ? label + '\n' + reason.path : label);
    }
  }

  // 編集内容の破棄は確認し、削除予定の復元はそのまま実行する。
  function revert(item: PendingChange) {
    async function apply() {
      try {
        await undo(item);
        setError('');
        if (items.length === 1 && !(item.deleted && (item.source || item.text !== undefined))) {
          setOpen(false);
          setMessage('');
        }
      } catch (reason) { setError(messages.errors[reason instanceof GithubApiError && reason.code ? reason.code : 'localStorage']); }
    }
    if (item.deleted) return void apply();
    Alert.alert(t.undo, item.entry.path + '\n' + t.undoHint, [
      { text: messages.auth.cancel, style: 'cancel' },
      { text: t.undo, style: 'destructive', onPress: () => void apply() },
    ]);
  }

  if (!items.length && !open) return null;
  return <>
    <Pressable accessibilityRole="button" style={[styles.row, { backgroundColor: colors.accentBg }]} onPress={() => setOpen(true)}>
      <UiText style={[styles.flex, { color: colors.text }]}>{t.pending(items.length)}</UiText>
      <UiText style={[styles.bold, { color: colors.accent }]}>{t.commit} ›</UiText>
    </Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={() => { if (!busy) setOpen(false); }}>
      <SafeAreaProvider>
        <BrowserPage>
          <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.row, { borderBottomWidth: 1, borderColor: colors.line }]}>
              <UiText style={[styles.flex, styles.title, { color: colors.text }]}>{t.pending(items.length)}</UiText>
              {!busy && <IconButton name="close" label={messages.auth.cancel} onPress={() => setOpen(false)} />}
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
              <UiText selectable style={{ color: colors.muted }}>{repository.id} · {repository.default_branch}</UiText>
              {items.map(item => <View key={item.entry.path} style={[styles.file, { borderColor: colors.line }]}>
                <UiText style={[styles.bold, { color: colors.muted }]}>{statusOf(item)}</UiText>
                <UiText style={[styles.flex, { color: colors.text }]}>{item.source ? item.source.path + ' → ' : ''}{item.entry.path}</UiText>
                <Pressable accessibilityRole="button" disabled={busy} onPress={() => revert(item)} hitSlop={8}>
                  <UiText style={{ color: colors.accent }}>{item.deleted ? t.restore : t.undo}</UiText>
                </Pressable>
              </View>)}
              <TextInput style={[styles.message, { color: colors.text, borderColor: colors.line, backgroundColor: colors.surface }]}
                multiline textAlignVertical="top" value={message} onChangeText={setMessage} editable={!busy}
                placeholder={t.message} accessibilityLabel={t.message} placeholderTextColor={colors.subtle} />
              {!!error && <UiText accessibilityRole="alert" selectable style={{ color: colors.text }}>{error}</UiText>}
              <Pressable accessibilityRole="button" disabled={disabled} onPress={submit}
                style={[styles.submit, { backgroundColor: colors.accentBg, opacity: disabled ? 0.55 : 1 }]}>
                <UiText style={[styles.bold, { color: colors.accent }]}>{busy ? t.sending : t.publish}</UiText>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </BrowserPage>
      </SafeAreaProvider>
    </Modal>
  </>;
}

// 長いファイルパスを折り返し、取り消し操作の領域を残す。
const styles = StyleSheet.create({
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, minHeight: 48 },
  content: { padding: 20, gap: 12 },
  file: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, borderBottomWidth: StyleSheet.hairlineWidth },
  message: { minHeight: 96, borderWidth: 1, padding: 12, borderRadius: 10, fontSize: 16 },
  submit: { alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 10 },
});
