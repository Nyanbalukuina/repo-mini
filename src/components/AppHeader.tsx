import UiText from '@/components/UiText';
import { StyleSheet, View } from 'react-native';
import { useSettings } from '@/providers/settings-provider';
import { Icon, IconButton, useBrowserTheme } from './browser-ui';

// 全画面共通のアプリ名・仮アイコン・設定ボタンを表示する。
export default function AppHeader({ onOpenSettings }: { onOpenSettings?: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <View style={[styles.header, { borderBottomColor: colors.line }]}>
      <View style={styles.brand}>
        <View style={[styles.brandIcon, { backgroundColor: colors.accentBg }]}>
          <Icon name="code" color={colors.accent} size={23} />
        </View>
        <UiText style={[styles.brandText, { color: colors.text }]}>RepoMini</UiText>
      </View>
      <IconButton name="settings" label={messages.settings} onPress={onOpenSettings} active={!onOpenSettings} />
    </View>
  );
}

// アプリ全体で共通のヘッダーレイアウト。
const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontWeight: '700', fontSize: 16, letterSpacing: -0.3 },
});

