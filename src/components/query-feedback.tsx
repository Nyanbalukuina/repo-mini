import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBrowserTheme } from './browser-ui';

// 初回取得と更新失敗を共通の表示で案内する。
export function QueryFeedback({ pending, error, onRetry }: {
  pending: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  const { colors } = useBrowserTheme();
  if (pending) {
    return <View accessibilityLiveRegion="polite" style={styles.feedback}><ActivityIndicator color={colors.accent} /><Text style={[styles.message, { color: colors.muted }]}>読み込み中...</Text></View>;
  }
  if (!error) return null;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.error, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <Text style={[styles.message, { color: colors.text }]}>取得できませんでした</Text>
      <Text style={[styles.detail, { color: colors.muted }]}>{error.message}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="再取得" onPress={onRetry} style={[styles.retry, { backgroundColor: colors.accentBg }]}>
        <Text style={[styles.buttonText, { color: colors.accent }]}>再試行</Text>
      </Pressable>
    </View>
  );
}

// キャッシュが表示されていても手動更新を行えるようにする。
export function RefreshButton({ fetching, onPress }: { fetching: boolean; onPress: () => void }) {
  const { colors } = useBrowserTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="一覧を更新" accessibilityState={{ disabled: fetching, busy: fetching }} onPress={onPress} disabled={fetching} style={[styles.refresh, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      {fetching && <ActivityIndicator size="small" color={colors.accent} />}
      <Text style={[styles.buttonText, { color: fetching ? colors.subtle : colors.accent }]}>{fetching ? '更新中' : '更新'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  feedback: { paddingVertical: 28, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  error: { padding: 16, borderWidth: 1, borderRadius: 12, alignItems: 'center', gap: 6, marginVertical: 14 },
  message: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  detail: { fontSize: 12, textAlign: 'center' },
  retry: { borderRadius: 8, paddingHorizontal: 16, paddingVertical: 9, marginTop: 6 },
  refresh: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, minHeight: 33, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  buttonText: { fontSize: 12, fontWeight: '600' },
});

