import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BrowserThemeProvider, useBrowserTheme } from '@/components/browser-ui';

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

export default function RootLayout() {
  return <BrowserThemeProvider><BrowserStack /></BrowserThemeProvider>;
}

