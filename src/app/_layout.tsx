import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ActivityIndicator, Platform } from 'react-native';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useBrowserTheme } from '@/components/browser-ui';
import { SettingsProvider } from '@/providers/settings-provider';
import { QueryProvider } from '@/providers/query-provider';

// 共通テーマで各画面のスタックナビゲーションを表示する。
function BrowserStack() {
  const { mode, colors } = useBrowserTheme();
  // 復元中の画面表示と未認証の直接アクセスを防ぐ。
  const { login, loading } = useAuth();
  const allowed = Platform.OS === 'web' || !!login;
  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={colors.accent} />;
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.backdrop } }}>
        <Stack.Protected guard={!allowed}><Stack.Screen name="login" /></Stack.Protected>
        <Stack.Protected guard={allowed}>
          <Stack.Screen name="index" />
          <Stack.Screen name="explore" />
          <Stack.Screen name="settings" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

// アプリ全体で設定とAPIキャッシュを共有する。
export default function RootLayout() {
  return <GestureHandlerRootView style={{ flex: 1 }}><QueryProvider><SettingsProvider><AuthProvider><BrowserStack /></AuthProvider></SettingsProvider></QueryProvider></GestureHandlerRootView>;
}

