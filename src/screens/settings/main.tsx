import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppHeader from '@/components/AppHeader';
import { BrowserPage, Icon, IconButton, useBrowserTheme } from '@/components/browser-ui';
import { useSettings, type Language, type ThemeMode } from '@/providers/settings-provider';

// 言語名は選択中の表示言語に関係なく識別できるようにする。
const languages: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
];

// 言語とテーマの設定画面を表示し、変更内容を即時反映する。
export default function SettingsMain({ onBack }: { onBack: () => void }) {
  const { colors } = useBrowserTheme();
  const { language, mode, messages, setLanguage, setMode } = useSettings();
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
          <Text style={[styles.title, { color: colors.text }]}>{messages.settings}</Text>
        </View>
        <Text style={[styles.sectionTitle, { color: colors.muted }]}>{messages.language}</Text>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          {languages.map((option, index) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: language === option.value }}
              onPress={() => setLanguage(option.value)}
              style={[styles.option, index > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}
            >
              <Text style={[styles.label, { color: colors.text }]}>{option.label}</Text>
              {language === option.value && <Icon name="check" color={colors.accent} size={20} />}
            </Pressable>
          ))}
        </View>
        <Text style={[styles.sectionTitle, { color: colors.muted }]}>{messages.appearance}</Text>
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
              <Text style={[styles.label, { color: colors.text }]}>{option.label}</Text>
              {mode === option.value && <Icon name="check" color={colors.accent} size={20} />}
            </Pressable>
          ))}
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
  group: { borderWidth: 1, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  option: { minHeight: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { flex: 1, fontSize: 15, fontWeight: '500' },
});

