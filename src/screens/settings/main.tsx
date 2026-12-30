import { useAuth } from '@/providers/auth-provider';
import UiText from '@/components/UiText';
import { Pressable, ScrollView, Switch, StyleSheet, View } from 'react-native';
import AppHeader from '@/components/AppHeader';
import { BrowserPage, Icon, IconButton, useBrowserTheme } from '@/components/browser-ui';
import { codeFontSizeRange, useSettings, type Language, type ThemeMode, type UiFontSize } from '@/providers/settings-provider';
import AccessLinks from '@/screens/repository/AccessLinks';
import CodeViewer from '@/screens/explorer/CodeViewer';

// 言語名は選択中の表示言語に関係なく識別できるようにする。
const languages: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
];
const uiSizes: UiFontSize[] = ['small', 'standard', 'large'];

// コード文字サイズを閲覧画面と同じ見た目で確認するためのサンプル。
const previewCode = 'const message = "Hello, World!";\nconsole.log(message);';

// 言語・テーマ・文字サイズの設定を表示し、変更内容を即時反映する。
export default function SettingsMain({ onBack }: { onBack: () => void }) {
  const { colors } = useBrowserTheme();
  const { autoCommit, setAutoCommit, language, mode, uiFontSize, codeFontSize, messages, setLanguage, setMode, setUiFontSize, setCodeFontSize } = useSettings();
  const { login, busy, issue, logout } = useAuth();
  const modes: { value: ThemeMode; label: string; icon: 'sun' | 'moon' }[] = [
    { value: 'light', label: messages.light, icon: 'sun' },
    { value: 'dark', label: messages.dark, icon: 'moon' },
  ];

  return (
    <BrowserPage>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <IconButton name="back" label={messages.back} onPress={onBack} />
          <UiText style={[styles.title, { color: colors.text }]}>{messages.settings}</UiText>
        </View>
        {/* 認証済みの端末ではアカウント名とログアウト操作を表示する。 */}
        {login && <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <View style={styles.option}>
            <UiText style={[styles.label, { color: colors.text }]}>GitHub · @{login}</UiText>
            <Pressable accessibilityRole="button" disabled={busy} onPress={logout} hitSlop={10}>
              <UiText style={{ color: colors.accent }}>{messages.auth.logout}</UiText>
            </Pressable>
          </View>
          <AccessLinks settings />
          {issue && <UiText style={{ color: colors.text }}>{messages.auth[issue]}</UiText>}
        </View>}
        {/* 既存の下書きは設定変更だけでは送信しない。 */}
        {login && <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <View style={styles.option}>
            <UiText style={[styles.label, { color: colors.text }]}>{messages.changes.auto}</UiText>
            <Switch accessibilityLabel={messages.changes.auto} value={autoCommit} onValueChange={setAutoCommit} />
          </View>
          <UiText style={{ paddingHorizontal: 14, paddingBottom: 12, color: colors.muted }}>{autoCommit ? messages.changes.autoHint : messages.changes.manualHint}</UiText>
        </View>}
        <UiText style={[styles.sectionTitle, { color: colors.muted }]}>{messages.language}</UiText>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {languages.map((option, index) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: language === option.value }}
              onPress={() => setLanguage(option.value)}
              style={[styles.option, index > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}
            >
              <UiText style={[styles.label, { color: colors.text }]}>{option.label}</UiText>
              {language === option.value && <Icon name="check" color={colors.accent} size={20} />}
            </Pressable>
          ))}
        </View>
        <UiText style={[styles.sectionTitle, { color: colors.muted }]}>{messages.appearance}</UiText>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {modes.map((option, index) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === option.value }}
              onPress={() => setMode(option.value)}
              style={[styles.option, index > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}
            >
              <Icon name={option.icon} size={21} />
              <UiText style={[styles.label, { color: colors.text }]}>{option.label}</UiText>
              {mode === option.value && <Icon name="check" color={colors.accent} size={20} />}
            </Pressable>
          ))}
        </View>
        <UiText style={[styles.sectionTitle, { color: colors.muted }]}>{messages.uiFontSize}</UiText>
        <View style={[styles.group, styles.sizeOptions, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {uiSizes.map((size, index) => (
            <Pressable
              key={size}
              accessibilityRole="button"
              accessibilityState={{ selected: uiFontSize === size }}
              onPress={() => setUiFontSize(size)}
              style={[styles.sizeOption, { backgroundColor: uiFontSize === size ? colors.accentBg : colors.surface }, index > 0 && { borderLeftWidth: 1, borderLeftColor: colors.line }]}
            >
              <UiText style={[styles.sizeLabel, { color: uiFontSize === size ? colors.accent : colors.text }]}>{messages[size]}</UiText>
            </Pressable>
          ))}
        </View>
        <View style={styles.sectionHeading}>
          <UiText style={[styles.sectionTitle, styles.inlineSectionTitle, { color: colors.muted }]}>{messages.codeFontSize}</UiText>
          <UiText style={[styles.defaultValue, { color: colors.subtle }]}>{messages.defaultCodeFontSize(codeFontSizeRange.default)}</UiText>
        </View>
        <View style={[styles.group, styles.stepper, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.decreaseCodeFontSize}
            accessibilityState={{ disabled: codeFontSize === codeFontSizeRange.min }}
            disabled={codeFontSize === codeFontSizeRange.min}
            onPress={() => setCodeFontSize(codeFontSize - 1)}
            style={[styles.stepButton, { borderRightWidth: 1, borderRightColor: colors.line }]}
          >
            <UiText style={[styles.stepLabel, { color: codeFontSize === codeFontSizeRange.min ? colors.subtle : colors.accent }]}>−</UiText>
          </Pressable>
          <UiText accessibilityLiveRegion="polite" style={[styles.stepValue, { color: colors.text }]}>{codeFontSize} px</UiText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={messages.increaseCodeFontSize}
            accessibilityState={{ disabled: codeFontSize === codeFontSizeRange.max }}
            disabled={codeFontSize === codeFontSizeRange.max}
            onPress={() => setCodeFontSize(codeFontSize + 1)}
            style={[styles.stepButton, { borderLeftWidth: 1, borderLeftColor: colors.line }]}
          >
            <UiText style={[styles.stepLabel, { color: codeFontSize === codeFontSizeRange.max ? colors.subtle : colors.accent }]}>+</UiText>
          </Pressable>
        </View>
        <View style={[styles.group, styles.codePreview, { backgroundColor: colors.background, borderColor: colors.line }]}>
          <CodeViewer filename="hello.js" content={previewCode} />
        </View>
      </ScrollView>
    </BrowserPage>
  );
}

// 設定項目を読みやすくコンパクトに配置する。
const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700' },
  sectionTitle: { fontSize: 13, fontWeight: '600', marginBottom: 8, marginTop: 12 },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 12, marginBottom: 8 },
  inlineSectionTitle: { marginTop: 0, marginBottom: 0 },
  defaultValue: { fontSize: 12 },
  group: { borderWidth: 1, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  option: { minHeight: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { flex: 1, fontSize: 15, fontWeight: '500' },
  sizeOptions: { flexDirection: 'row' },
  sizeOption: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 8 },
  sizeLabel: { fontSize: 14, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepButton: { minWidth: 58, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  stepLabel: { fontSize: 21, fontWeight: '600' },
  stepValue: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '600' },
  codePreview: { padding: 12 },
});

