import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Animated, Easing, Image, Platform, StyleSheet, View, useColorScheme } from 'react-native';
import { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useBrowserTheme } from '@/components/browser-ui';
import { SettingsProvider } from '@/providers/settings-provider';
import { QueryProvider } from '@/providers/query-provider';

// 端末の起動画面を同じ画像のアプリ内表示へ引き継ぐまで維持する。
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

// 初期画面の配置後に一度だけフェードし、完了後はタッチを遮らないよう取り除く。
function LaunchScreen({ ready }: { ready: boolean }) {
  const dark = useColorScheme() === 'dark';
  const [loaded, setLoaded] = useState(false);
  const [finished, setFinished] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!loaded || !ready || finished) return;
    SplashScreen.hide();
    const animation = Animated.timing(opacity, {
      toValue: 0, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(result => { if (result.finished) setFinished(true); });
    return () => animation.stop();
  }, [finished, loaded, opacity, ready]);

  if (finished) return null;
  return (
    <Animated.View style={[styles.launch, { opacity, backgroundColor: dark ? '#0B1421' : '#FFFFFF' }]}>
      <Image accessibilityLabel="RepoMini" style={styles.logo} resizeMode="contain" fadeDuration={0}
        source={dark ? require('@/assets/images/splash-dark.png') : require('@/assets/images/splash-icon.png')}
        onLoadEnd={() => setLoaded(true)} onError={() => setLoaded(true)} />
    </Animated.View>
  );
}

// 設定と認証の復元後に、ログイン画面またはリポジトリ一覧を準備する。
function BrowserStack() {
  const { mode, colors } = useBrowserTheme();
  const { login, loading } = useAuth();
  const [ready, setReady] = useState(false);
  const allowed = Platform.OS === 'web' || !!login;
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {!loading && (
        <View style={styles.root} onLayout={() => setReady(true)}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.backdrop } }}>
            <Stack.Protected guard={!allowed}><Stack.Screen name="login" /></Stack.Protected>
            <Stack.Protected guard={allowed}>
              <Stack.Screen name="index" />
              <Stack.Screen name="explore" />
              <Stack.Screen name="settings" />
            </Stack.Protected>
          </Stack>
        </View>
      )}
      <LaunchScreen ready={ready} />
    </>
  );
}

// ネイティブの起動画面と同じ幅・中央位置で表示する。
const styles = StyleSheet.create({
  root: { flex: 1 },
  launch: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 176, height: 176 },
});

// アプリ全体で設定とAPIキャッシュを共有する。
export default function RootLayout() {
  return <GestureHandlerRootView style={styles.root}><QueryProvider><SettingsProvider><AuthProvider><BrowserStack /></AuthProvider></SettingsProvider></QueryProvider></GestureHandlerRootView>;
}

