import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon, useBrowserTheme } from './browser-ui';
import { GithubApiError } from '@/api/github';

// 初回取得と更新失敗を共通の表示で案内する。
export function QueryFeedback({ pending, error, onRetry }: {
  pending: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  if (pending) {
    return <View accessibilityLiveRegion="polite" style={styles.feedback}><ActivityIndicator color={colors.accent} /><UiText style={[styles.message, { color: colors.muted }]}>{messages.loading}</UiText></View>;
  }
  if (!error) return null;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.error, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <UiText style={[styles.message, { color: colors.text }]}>{messages.loadFailed}</UiText>
      <UiText style={[styles.detail, { color: colors.muted }]}>{error instanceof GithubApiError && error.code ? messages.errors[error.code] : error.message}</UiText>
      <Pressable accessibilityRole="button" accessibilityLabel={messages.retry} onPress={onRetry} style={[styles.retry, { backgroundColor: colors.accentBg }]}>
        <UiText style={[styles.buttonText, { color: colors.accent }]}>{messages.retry}</UiText>
      </Pressable>
    </View>
  );
}

// キャッシュが表示されていても手動更新を行えるようにする。
export function RefreshButton({ fetching, onPress }: { fetching: boolean; onPress: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={fetching ? messages.refreshing : messages.refresh}
      accessibilityState={{ disabled: fetching, busy: fetching }}
      onPress={onPress}
      disabled={fetching}
      style={({ pressed }) => [styles.refresh, { backgroundColor: pressed ? colors.raised : colors.surface, borderColor: colors.line }]}
    >
      {fetching ? <ActivityIndicator size="small" color={colors.accent} /> : <Icon name="refresh" size={21} color={colors.accent} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  feedback: { paddingVertical: 28, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  error: { padding: 16, borderWidth: 1, borderRadius: 12, alignItems: 'center', gap: 6, marginVertical: 14 },
  message: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  detail: { fontSize: 12, textAlign: 'center' },
  retry: { borderRadius: 8, paddingHorizontal: 16, paddingVertical: 9, marginTop: 6 },
  refresh: { width: 42, height: 42, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 12, fontWeight: '600' },
});

