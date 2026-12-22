import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useBrowserTheme } from '@/components/browser-ui';
import { SettingsProvider } from '@/providers/settings-provider';
import { QueryProvider } from '@/providers/query-provider';

// 共通テーマで各画面のスタックナビゲーションを表示する。
function BrowserStack() {
  const { mode, colors } = useBrowserTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.backdrop } }} />
    </>
  );
}

// アプリ全体で設定とAPIキャッシュを共有する。
export default function RootLayout() {
  return <QueryProvider><SettingsProvider><BrowserStack /></SettingsProvider></QueryProvider>;
}

