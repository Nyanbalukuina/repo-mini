import * as Clipboard from 'expo-clipboard';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { GithubApiError, validFilename } from '@/api/github';
import { useChanges } from '@/providers/changes-provider';
import { useDirectory, useSavedFile } from '@/api/github-queries';
import type { DirectoryEntry } from '@/api/types';
import { useBrowserTheme } from '@/components/browser-ui';
import UiText from '@/components/UiText';
import { useAuth } from '@/providers/auth-provider';
import { useSettings } from '@/providers/settings-provider';
import CodeViewer from './CodeViewer';
import MarkdownPreview from './MarkdownPreview';

// 編集開始時のファイル情報は保存が完了するまで固定する。
interface Props {
  ref: Ref<{ close: () => void }>;
  repositoryId: string;
  branch: string;
  folder: string;
  original: DirectoryEntry | null;
  initial: string;
  onCancel: () => void;
  onSaved: (entry: DirectoryEntry) => void;
}

// ネイティブの入力欄で日本語変換を扱い、表示確認には既存のビューアーを使う。
export default function TextEditor({ ref, repositoryId, branch, folder, original, initial, onCancel, onSaved }: Props) {
  const { colors } = useBrowserTheme();
  const { messages, codeFontSize } = useSettings();
  const t = messages.editor;
  const { saveFile, editing } = useAuth();
  const { writable, manual, stage } = useChanges();
  const directory = useDirectory(writable ? repositoryId : '', branch, folder);
  const updateCache = useSavedFile(repositoryId, branch, folder);
  const [name, setName] = useState(original?.name ?? '');
  const [text, setText] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  const dirty = text !== initial || (!original && !!name);
  const markdown = /\.(md|markdown)$/i.test(name);
  const canSave = writable && !saving && !!saveFile && (original ? dirty : !!name.trim());

  // 認証の更新失敗で入力内容が破棄されないように編集中であることを共有する。
  useEffect(() => {
    editing.current = true;
    return () => {
      editing.current = false;
      pending.current?.abort();
    };
  }, [editing]);

  // キャンセルと Android の戻る操作を同じ確認処理に通す。
  function close() {
    if (pending.current) return;
    if (!dirty) return onCancel();
    Alert.alert(t.discardTitle, t.discardBody, [
      { text: t.keep, style: 'cancel' },
      { text: t.discard, style: 'destructive', onPress: onCancel },
    ]);
  }
  useImperativeHandle(ref, () => ({ close }));

  // 競合や通信障害が起きた場合、明示操作で編集内容を退避する。
  async function copyDraft() {
    try {
      if (await Clipboard.setStringAsync(text)) return Alert.alert(t.copied);
    } catch {
      // 端末がクリップボードへの書き込みを拒否した場合は手動コピーを案内する。
    }
    Alert.alert(t.copyFailed);
  }

  // 二重送信を防ぎ、失敗した場合は入力内容と元の SHA をそのまま残す。
  async function save() {
    if (!saveFile || !canSave || pending.current) return;
    if (!original && !validFilename(name)) return setError(messages.errors.invalidName);
    Keyboard.dismiss();
    const controller = new AbortController();
    pending.current = controller;
    setSaving(true);
    setError('');
    try {
      const change = { writable, repositoryId, branch, folder, name, text, original };
      const saved = manual ? await stage(change, directory.data ?? []) : await saveFile(change, controller.signal);
      if (controller.signal.aborted) return;
      if (!manual) updateCache(saved, text);
      onSaved(saved);
    } catch (reason) {
      if (controller.signal.aborted) return;
      const code = reason instanceof GithubApiError ? reason.code : undefined;
      setError(!code || code === 'network' ? messages.errors.saveUnknown : messages.errors[code]);
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  // 保存先のブランチとパスを表示し、端末保存と即時コミットを区別する。
  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.toolbar, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <Pressable accessibilityRole="button" disabled={saving} onPress={close} style={styles.action}>
          <UiText style={{ color: colors.muted }}>{messages.auth.cancel}</UiText>
        </Pressable>
        <UiText numberOfLines={1} style={[styles.title, { color: colors.text }]}>{dirty ? '● ' : ''}{original?.name ?? t.create}</UiText>
        <Pressable accessibilityRole="button" disabled={!canSave} onPress={save} style={styles.action}>
          <UiText style={[styles.strong, { color: canSave ? colors.accent : colors.subtle }]}>{!writable ? messages.readOnly : saving ? t.saving : t.save}</UiText>
        </Pressable>
      </View>
      {!original && <TextInput accessibilityLabel={t.filename} placeholder={t.filename} placeholderTextColor={colors.subtle}
        value={name} onChangeText={value => { setName(value); setError(''); }} autoFocus editable={writable && !saving}
        autoCorrect={false} autoCapitalize="none" style={[styles.filename, { color: colors.text, borderColor: colors.line }]} />}
      <View style={[styles.toolbar, { borderColor: colors.line }]}>
        <UiText numberOfLines={2} ellipsizeMode="middle" style={[styles.path, { color: colors.muted }]}>
          {manual ? messages.changes.local : t.destination} {repositoryId} · {branch} / {folder ? folder + '/' : ''}{name}
        </UiText>
        <Pressable accessibilityRole="button" style={styles.action} onPress={() => { Keyboard.dismiss(); setPreview(!preview); }}>
          <UiText style={[styles.strong, { color: colors.accent }]}>{preview ? t.edit : markdown ? messages.markdownPreview : t.code}</UiText>
        </Pressable>
      </View>
      {(!writable || !!error) && <View style={[styles.toolbar, { borderColor: colors.line, backgroundColor: colors.accentBg }]}>
        <UiText accessibilityRole="alert" style={[styles.error, { color: colors.text }]}>{writable ? error : messages.errors.forbidden}</UiText>
        <Pressable accessibilityRole="button" style={styles.action} onPress={copyDraft}>
          <UiText style={{ color: colors.accent }}>{t.copy}</UiText>
        </Pressable>
      </View>}
      {/* コードは行番号・構文色付きで確認し、Markdown はレンダリングする。 */}
      {preview ? markdown ? <MarkdownPreview content={text} onScroll={() => {}} /> : (
        <ScrollView style={styles.fill} contentContainerStyle={styles.padding}>
          <CodeViewer filename={name} content={text} />
        </ScrollView>
      ) : (
        <TextInput accessibilityLabel={t.body} placeholder={t.body} placeholderTextColor={colors.subtle}
          multiline textAlignVertical="top" editable={writable && !saving} autoFocus={!!original} value={text} onChangeText={setText}
          autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="default"
          style={[styles.fill, styles.padding, styles.input, { color: colors.text, fontSize: codeFontSize, lineHeight: Math.round(codeFontSize * 1.55) }]} />
      )}
    </KeyboardAvoidingView>
  );
}

// 小さい画面でも操作領域と本文の表示領域を確保する。
const styles = StyleSheet.create({
  fill: { flex: 1 },
  toolbar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  action: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 3 },
  title: { flex: 1, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  strong: { fontWeight: '600' },
  path: { flex: 1, fontSize: 12 },
  filename: { paddingHorizontal: 16, minHeight: 48, fontSize: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  padding: { padding: 16 },
  input: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) },
  error: { flex: 1, paddingVertical: 10, fontSize: 13 },
});
