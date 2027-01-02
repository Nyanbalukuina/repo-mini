import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { joinPath, parentOf } from '@/api/file-actions';
import { GithubApiError } from '@/api/github';
import { useDirectory } from '@/api/github-queries';
import type { DirectoryEntry, Repository } from '@/api/types';
import FileIcon from '@/components/FileIcon';
import { Icon, useBrowserTheme } from '@/components/browser-ui';
import { QueryFeedback } from '@/components/query-feedback';
import UiText from '@/components/UiText';
import { useChanges } from '@/providers/changes-provider';
import { useSettings } from '@/providers/settings-provider';

type Step = 'menu' | 'rename' | 'move' | 'folder' | 'delete';

// 一つのシート内で操作選択、入力、移動先選択を切り替える。
export default function FileActions({ repository, folder, entry, rename, onCreate, onClose }: {
  repository: Repository; rename?: boolean; folder: string; entry?: DirectoryEntry; onCreate: () => void; onClose: () => void;
}) {
  const { colors, mode } = useBrowserTheme();
  const { messages } = useSettings();
  const { organize, remove, busy, manual } = useChanges();
  const t = messages.files;
  const c = messages.changes;
  const [step, setStep] = useState<Step>(rename ? 'rename' : 'menu');
  const [destination, setDestination] = useState(folder);
  const [name, setName] = useState(rename ? entry?.name ?? '' : '');
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);
  const query = useDirectory(repository.id, repository.default_branch, destination);
  const title = { menu: entry?.name ?? t.add, move: t.destination, folder: t.folder, rename: t.rename, delete: c.delete }[step];

  // iOSでは前のモーダルを閉じ終えてから新規ファイルのエディターを開く。
  function newFile() {
    if (Platform.OS === 'ios') setClosing(true);
    else { onClose(); onCreate(); }
  }

  // 移動中に作成したフォルダーはそのまま移動先として開く。
  async function submit() {
    if (busy) return;
    setError('');
    try {
      if (step === 'delete' && entry) await remove(entry);
      else {
        if (!query.isSuccess || !query.data) return;
        const target = step === 'move' && entry ? entry.name : name;
        await organize(destination, target, query.data, step === 'folder' ? undefined : entry);
        if (step === 'folder' && entry) {
          setDestination(joinPath(destination, name));
          setStep('move');
          return;
        }
      }
      onClose();
    } catch (reason) {
      const code = reason instanceof GithubApiError ? reason.code : undefined;
      setError(messages.errors[code ?? 'saveFailed']);
    }
  }

  // フォルダー移動後は前の階層で発生したエラーを消す。
  function navigate(path: string) {
    setError('');
    setDestination(path);
  }
  function startFolder() {
    setName('');
    setError('');
    setStep('folder');
  }
  // メニューでは短いラベルを添え、読み上げには正式な操作名を使用する。
  const danger = mode === 'dark' ? '#FF8F98' : '#B82035';
  function tile(icon: 'rename' | 'move' | 'trash' | 'filePlus' | 'folderPlus', caption: string, label: string, action: () => void) {
    const destructive = icon === 'trash';
    const tint = destructive ? danger : colors.accent;
    return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={busy} onPress={action}
      style={({ pressed }) => [styles.tile, { opacity: pressed ? 0.55 : 1 }]}>
      <View style={[styles.symbol, { backgroundColor: destructive ? danger + '18' : colors.accentBg }]}>
        <Icon name={icon} color={tint} size={27} />
      </View>
      <UiText style={{ fontSize: 12, color: destructive ? danger : colors.muted }}>{caption}</UiText>
    </Pressable>;
  }

  // 確定・閉じる・階層移動はタップ領域を確保し、色でも有効状態を区別する。
  function control(icon: 'close' | 'check' | 'folderPlus' | 'back' | 'repository', label: string, action: () => void, disabled = false) {
    const active = icon === 'check' || icon === 'folderPlus';
    return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={busy || disabled} onPress={action}
      style={({ pressed }) => [styles.control, { backgroundColor: active ? colors.accentBg : pressed ? colors.raised : 'transparent',
        opacity: disabled || busy ? 0.35 : pressed ? 0.6 : 1 }]}>
      <Icon name={icon} color={active ? colors.accent : colors.muted} size={23} />
    </Pressable>;
  }
  function cancel() {
    if (busy) return;
    if (step === 'folder' && entry) { setStep('move'); setError(''); }
    else onClose();
  }
  const moving = step === 'move';
  const editing = step === 'rename' || step === 'folder';
  const confirmLabel = moving ? t.here : step === 'folder' ? t.create : t.rename;
  const disabled = !query.isSuccess || (moving ? folder === destination : !name.trim() || (step === 'rename' && name === entry?.name));

  return <Modal transparent visible={!closing} animationType="fade" onRequestClose={cancel}
    onDismiss={() => { if (closing) { onClose(); onCreate(); } }}>
    <SafeAreaProvider>
      <SafeAreaView style={styles.overlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.center}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={cancel} />
          <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <View style={styles.row}>
              {step === 'menu' && entry && <FileIcon entry={entry} />}
              {step !== 'menu' && control('close', messages.auth.cancel, cancel)}
              <UiText accessibilityRole="header" numberOfLines={1} ellipsizeMode="middle"
                style={[styles.title, { color: colors.text, textAlign: step === 'menu' ? 'left' : 'center' }]}>{title}</UiText>
              {step === 'menu' && control('close', messages.auth.cancel, cancel)}
              {busy ? <ActivityIndicator accessibilityLabel={c.sending} style={styles.control} /> :
                (moving || editing) && control('check', confirmLabel, submit, disabled)}
              {step === 'delete' && !busy && <View style={styles.control} />}
            </View>
            {step === 'menu' && <View style={styles.row}>
              {entry ? <>
                {tile('rename', t.shortRename, t.rename, () => { setName(entry.name); setStep('rename'); })}
                {tile('move', t.move, t.move, () => setStep('move'))}
                {tile('trash', c.delete, c.delete, () => setStep('delete'))}
              </> : <>
                {tile('filePlus', t.shortFile, messages.editor.create, newFile)}
                {tile('folderPlus', t.shortFolder, t.folder, startFolder)}
              </>}
            </View>}
            {step === 'delete' && entry && <>
              <UiText style={{ color: colors.text, fontWeight: '600' }}>{entry.name}</UiText>
              <UiText style={{ color: colors.muted }}>{!manual ? c.immediate : entry.sha ? c.schedule : c.cancelAdd}</UiText>
              <Pressable accessibilityRole="button" disabled={busy} onPress={submit}
                style={[styles.row, { justifyContent: 'center', backgroundColor: danger + '18', borderRadius: 12 }]}>
                <Icon name="trash" color={danger} size={20} />
                <UiText style={{ color: danger, fontWeight: '600' }}>{c.delete}</UiText>
              </Pressable>
            </>}
            {moving && <>
              <View style={[styles.row, { backgroundColor: colors.background, borderRadius: 12 }]}>
                {control('repository', messages.rootFolder, () => navigate(''), !destination)}
                {!!destination && control('back', messages.parentFolder, () => navigate(parentOf(destination)))}
                <UiText numberOfLines={2} ellipsizeMode="middle" style={{ flex: 1, color: colors.text }}>{repository.name}/{destination}</UiText>
              </View>
              <ScrollView key={destination} style={{ maxHeight: 250 }}>
                {query.data?.filter(row => row.type === 'dir').map(row =>
                  <Pressable accessibilityRole="button" accessibilityLabel={messages.openFolder(row.name)}
                    key={row.path} disabled={busy} onPress={() => navigate(row.path)}
                    style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }]}>
                    <FileIcon entry={row} />
                    <UiText numberOfLines={1} style={{ flex: 1, color: colors.text }}>{row.name}</UiText>
                    <Icon name="forward" size={17} color={colors.subtle} />
                  </Pressable>)}
              </ScrollView>
              <View style={styles.row}>
                {entry && <FileIcon entry={entry} />}
                <UiText numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1, color: colors.muted }}>{entry?.name}</UiText>
                {control('folderPlus', t.folder, startFolder, !query.isSuccess)}
              </View>
            </>}
            {editing && <>
              <TextInput autoFocus autoCapitalize="none" autoCorrect={false} editable={!busy}
                accessibilityLabel={step === 'folder' ? t.name : messages.editor.filename}
                placeholder={step === 'folder' ? t.name : messages.editor.filename} placeholderTextColor={colors.subtle}
                value={name} onChangeText={value => { setName(value); setError(''); }}
                style={[styles.input, { color: colors.text, borderColor: colors.line }]} />
              {step === 'folder' && <UiText style={{ color: colors.muted, fontSize: 12 }}>{t.hint}</UiText>}
            </>}
            {(moving || editing) && <QueryFeedback pending={query.isPending} error={query.error} onRetry={() => void query.refetch()} />}
            {!!error && <UiText accessibilityRole="alert" style={{ color: colors.text }}>{error}</UiText>}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  </Modal>;
}

// 小さい画面では移動先リストだけをスクロールさせる。
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  sheet: { width: '100%', maxWidth: 380, maxHeight: '100%', padding: 18, borderRadius: 18, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46 },
  title: { flex: 1, fontWeight: '600', fontSize: 16 },
  tile: { flex: 1, alignItems: 'center', gap: 7, paddingVertical: 6 },
  symbol: { width: 56, height: 56, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  control: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 16 },
});
