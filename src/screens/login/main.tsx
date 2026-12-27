import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { clientId, verificationUrl } from '@/api/github-auth';
import { BrowserPage, useBrowserTheme } from '@/components/browser-ui';
import UiText from '@/components/UiText';
import { useAuth } from '@/providers/auth-provider';
import { useSettings } from '@/providers/settings-provider';

// 認証コードのコピーとブラウザ起動は利用者の操作時だけ行う。
export default function LoginMain() {
  const { colors } = useBrowserTheme();
  const { messages: { auth: t } } = useSettings();
  const { busy, code, issue, start, cancel, progress, resume } = useAuth();
  const [notice, setNotice] = useState('');
  async function copy() {
    try { setNotice(await Clipboard.setStringAsync(code!) ? t.copied : t.manual); }
    catch { setNotice(t.manual); }
  }

  // テーマと文字サイズに合わせて操作ボタンを描画する。
  function button(label: string, onPress: () => void) {
    return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button, { backgroundColor: colors.accentBg }]}>
      <UiText style={[styles.label, { color: colors.accent }]}>{label}</UiText>
    </Pressable>;
  }

  // ブラウザを開けない場合も認証先とコードを手入力できるようにする。
  return <BrowserPage>
    <ScrollView contentContainerStyle={styles.page}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <UiText style={[styles.title, { color: colors.text }]}>RepoMini</UiText>
        <UiText style={{ color: colors.muted }}>{t.description}</UiText>
        {!clientId && <UiText style={{ color: colors.text }}>{t.configuration}</UiText>}
        {issue && <UiText accessibilityRole="alert" style={{ color: colors.text }}>{t[issue]}</UiText>}
        {code && <>
          <UiText style={{ color: colors.text }}>{t.instructions}</UiText>
          <UiText selectable style={[styles.code, { color: colors.text }]}>{code}</UiText>
          {button(t.copy, copy)}
          {notice && <UiText accessibilityLiveRegion="polite" style={{ color: colors.muted }}>{notice}</UiText>}
          <UiText selectable style={{ color: colors.muted }}>{verificationUrl}</UiText>
          {button(t.open, () => { void Linking.openURL(verificationUrl).catch(() => setNotice(t.manual)); })}
        </>}
        {busy ? <>
          {/* 承認待ちは操作案内を表示し、通信中だけインジケーターを表示する。 */}
          {progress !== 'waiting' && <ActivityIndicator color={colors.accent} />}
          <UiText accessibilityLiveRegion="polite" style={{ color: colors.text }}>{t[progress]}</UiText>
          {progress !== 'approved' && button(t.cancel, cancel)}
        </> : !!clientId && (resume
          ? button(t.resume, resume)
          : button(t.start, () => { setNotice(''); start(); }))}
      </View>
    </ScrollView>
  </BrowserPage>;
}

// 小さい端末では縦スクロールし、タブレットではカード幅を制限する。
const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, borderRadius: 16, borderWidth: 1, padding: 22, gap: 16 },
  title: { fontSize: 28, fontWeight: '700' },
  code: { fontSize: 26, fontWeight: '700', letterSpacing: 2, textAlign: 'center' },
  button: { minHeight: 48, padding: 12, borderRadius: 10, justifyContent: 'center' },
  label: { textAlign: 'center', fontWeight: '600', fontSize: 16 },
});
