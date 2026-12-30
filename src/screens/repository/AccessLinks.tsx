import { Alert, Linking, Pressable, View } from 'react-native';
import { useRepositories } from '@/api/github-queries';
import UiText from '@/components/UiText';
import { useBrowserTheme } from '@/components/browser-ui';
import { QueryFeedback } from '@/components/query-feedback';
import { useSettings } from '@/providers/settings-provider';

// GitHub 側での選択と権限変更を初回案内・設定画面で共有する。
export default function AccessLinks({ settings = false }: { settings?: boolean }) {
  const { messages } = useSettings();
  const { colors } = useBrowserTheme();
  const query = useRepositories();
  const { data } = query;
  if (!data) return <QueryFeedback pending={query.isPending} error={query.error} onRetry={() => void query.refetch()} />;

  // 組織と個人で異なるインストール設定画面を開く。
  function link(label: string, url: string) {
    return <Pressable key={url} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}
      onPress={() => void Linking.openURL(url).catch(() => Alert.alert(messages.linkError))}>
      <UiText style={{ color: colors.accent, fontWeight: '600' }}>{label} ↗</UiText>
    </Pressable>;
  }

  return <View style={{ padding: 14, gap: 4 }}>
    {settings && <UiText style={{ color: colors.text, fontWeight: '600' }}>{messages.manageAccess}</UiText>}
    {!data.repositories.length && <UiText style={{ color: colors.muted }}>
      {data.installations.length ? messages.accessHint : messages.installHint}
    </UiText>}
    {data.installations.map(({ account, id }) => {
      const prefix = account?.type === 'Organization' ? '/organizations/' + encodeURIComponent(account.login) : '';
      return link(messages.manageAccess + (account ? ' · @' + account.login : ''), 'https://github.com' + prefix + '/settings/installations/' + id);
    })}
    {link(messages.installApp, 'https://github.com/apps/repomini/installations/new')}
  </View>;
}
