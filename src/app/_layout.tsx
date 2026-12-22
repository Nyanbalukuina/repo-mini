import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BrowserThemeProvider, useBrowserTheme } from '@/components/browser-ui';
import { QueryProvider } from '@/providers/query-provider';

// UI検証用の2画面を共通テーマとスタックナビゲーションで表示する。
function BrowserStack() {
  const { mode, colors } = useBrowserTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.backdrop } }} />
    </>
  );
}

// アプリ全体でテーマとAPIキャッシュを共有する。
export default function RootLayout() {
  return <QueryProvider><BrowserThemeProvider><BrowserStack /></BrowserThemeProvider></QueryProvider>;
}

