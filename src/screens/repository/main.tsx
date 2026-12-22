import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { repositoriesQueryOptions } from '@/api/github-queries';
import { BrowserPage, Icon, ThemeButton, useBrowserTheme } from '@/components/browser-ui';
import { QueryFeedback, RefreshButton } from '@/components/query-feedback';
import RepositoryFilter, { type Filter } from './RepositoryFilter';
import RepositoryList from './RepositoryList';

// リポジトリ一覧画面の状態管理と画面構成を担当する。
export default function RepositoryMain({ onSelectRepository }: { onSelectRepository: (repositoryId: string) => void }) {
  const { colors } = useBrowserTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const repositoryQuery = useQuery(repositoriesQueryOptions);

  // キャッシュされたデータから検索・公開範囲による絞り込みを行う。
  const normalizedQuery = query.trim().toLowerCase();
  const repositories = (repositoryQuery.data ?? []).filter((repo) => {
    const matchesQuery = (repo.owner + '/' + repo.name + ' ' + repo.description).toLowerCase().includes(normalizedQuery);
    return matchesQuery && (filter === 'all' || repo.private === (filter === 'private'));
  });

  // 手動更新と再試行では同じ取得処理を呼び出す。
  function refresh() {
    void repositoryQuery.refetch();
  }

  return (
    <BrowserPage>
      <View style={[styles.header, { borderBottomColor: colors.line }]}>
        <View style={styles.brand}>
          <View style={[styles.brandIcon, { backgroundColor: colors.accentBg }]}>
            <Icon name="code" color={colors.accent} size={23} />
          </View>
          <Text style={[styles.brandText, { color: colors.text }]}>RepoMini</Text>
        </View>
        <ThemeButton />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Text style={[styles.title, { color: colors.text }]}>リポジトリ</Text>
          <View style={styles.headingActions}>
            {repositoryQuery.data && <Text style={[styles.count, { color: colors.subtle }]}>{repositories.length} 件</Text>}
            <RefreshButton fetching={repositoryQuery.isFetching} onPress={refresh} />
          </View>
        </View>
        <Text style={[styles.subtitle, { color: colors.muted }]}>閲覧するリポジトリを選択</Text>
        <RepositoryFilter query={query} filter={filter} onChangeQuery={setQuery} onChangeFilter={setFilter} />
        <QueryFeedback pending={repositoryQuery.isPending} error={repositoryQuery.error} onRetry={refresh} />
        <RepositoryList repositories={repositories} showEmpty={repositoryQuery.isSuccess} onSelectRepository={onSelectRepository} />
      </ScrollView>
    </BrowserPage>
  );
}

// 画面全体のヘッダーとレイアウトだけを管理する。
const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontWeight: '700', fontSize: 16, letterSpacing: -0.3 },
  content: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 32 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.9 },
  headingActions: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  count: { fontSize: 13, fontWeight: '500' },
  subtitle: { fontSize: 14, marginTop: 8, marginBottom: 22 },
});

