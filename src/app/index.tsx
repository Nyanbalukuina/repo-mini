import { BrowserPage, Icon, SearchField, ThemeButton, useBrowserTheme } from '@/components/browser-ui';
import { repositoriesQueryOptions } from '@/api/github-queries';
import type { Repository } from '@/api/types';
import { QueryFeedback, RefreshButton } from '@/components/query-feedback';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const filters = [
  { value: 'all', label: 'すべて' },
  { value: 'private', label: 'Private' },
  { value: 'public', label: 'Public' },
] as const;
type Filter = typeof filters[number]['value'];
const languageColors: Record<string, string> = { Markdown: '#8D98FF', TypeScript: '#579DDE', Python: '#E0BC58' };

// 一覧からリポジトリを選択すると、そのルートディレクトリを表示する。
function RepositoryCard({ repository }: { repository: Repository }) {
  const { colors } = useBrowserTheme();
  const date = repository.updated_at.slice(0, 10).replaceAll('-', '/');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={repository.name + ' を開く'} onPress={() => router.push({ pathname: '/explore', params: { repositoryId: repository.id } })} style={({ pressed }) => [styles.card, { borderColor: colors.line, backgroundColor: pressed ? colors.raised : colors.surface }]}>
      <View style={styles.cardTop}>
        <View style={[styles.repoIcon, { backgroundColor: colors.accentBg }]}><Icon name="repository" color={colors.accent} size={24} /></View>
        <View style={styles.repoTitle}>
          <Text style={[styles.repoOwner, { color: colors.subtle }]}>{repository.owner}</Text>
          <Text style={[styles.repoName, { color: colors.text }]} numberOfLines={1}>{repository.name}</Text>
        </View>
        <View style={[styles.visibility, { borderColor: colors.line }]}>
          <Icon name={repository.private ? 'lock' : 'public'} size={13} color={colors.muted} />
          <Text style={[styles.visibilityLabel, { color: colors.muted }]}>{repository.private ? 'Private' : 'Public'}</Text>
        </View>
        <Icon name="forward" color={colors.subtle} size={18} />
      </View>
      <Text style={[styles.description, { color: colors.muted }]}>{repository.description}</Text>
      <View style={styles.cardFooter}>
        <View style={styles.metadata}><View style={[styles.dot, { backgroundColor: languageColors[repository.language] ?? colors.accent }]} /><Text style={[styles.metaText, { color: colors.muted }]}>{repository.language}</Text></View>
        <View style={styles.metadata}><Icon name="branch" size={15} color={colors.subtle} /><Text style={[styles.metaText, { color: colors.muted }]}>{repository.default_branch}</Text></View>
        <Text style={[styles.date, { color: colors.subtle }]}>{date}</Text>
      </View>
    </Pressable>
  );
}

// APIの取得状態と検索・絞り込みの状態を管理する。
export default function RepositoriesScreen() {
  const { colors } = useBrowserTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const repositoryQuery = useQuery(repositoriesQueryOptions);
  const normalizedQuery = query.trim().toLowerCase();
  const repositories = (repositoryQuery.data ?? []).filter((repo) => {
    const matchesQuery = (repo.owner + '/' + repo.name + ' ' + repo.description).toLowerCase().includes(normalizedQuery);
    return matchesQuery && (filter === 'all' || repo.private === (filter === 'private'));
  });

  return (
    <BrowserPage>
      <View style={[styles.header, { borderBottomColor: colors.line }]}>
        <View style={styles.brand}><View style={[styles.brandIcon, { backgroundColor: colors.accentBg }]}><Icon name="code" color={colors.accent} size={23} /></View><Text style={[styles.brandText, { color: colors.text }]}>RepoMini</Text></View>
        <ThemeButton />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}><Text style={[styles.title, { color: colors.text }]}>リポジトリ</Text><View style={styles.headingActions}>{repositoryQuery.data && <Text style={[styles.count, { color: colors.subtle }]}>{repositories.length} 件</Text>}<RefreshButton fetching={repositoryQuery.isFetching} onPress={() => { void repositoryQuery.refetch(); }} /></View></View>
        <Text style={[styles.subtitle, { color: colors.muted }]}>閲覧するリポジトリを選択</Text>
        <SearchField value={query} onChangeText={setQuery} placeholder="リポジトリを検索" />
        <View style={styles.filters}>
          {filters.map((item) => (
            <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: filter === item.value }} onPress={() => setFilter(item.value)} style={[styles.filter, { backgroundColor: filter === item.value ? colors.accentBg : colors.surface, borderColor: filter === item.value ? colors.accent : colors.line }]}>
              <Text style={[styles.filterText, { color: filter === item.value ? colors.accent : colors.muted }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
        <QueryFeedback pending={repositoryQuery.isPending} error={repositoryQuery.error} onRetry={() => { void repositoryQuery.refetch(); }} />
        <View style={styles.list}>{repositories.map((repository) => <RepositoryCard key={repository.id} repository={repository} />)}</View>
        {repositoryQuery.isSuccess && repositories.length === 0 && <Text style={[styles.empty, { color: colors.muted }]}>該当するリポジトリがありません</Text>}
      </ScrollView>
    </BrowserPage>
  );
}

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
  filters: { flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 22 },
  filter: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 9, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: '600' },
  list: { gap: 11 },
  card: { padding: 15, borderWidth: 1, borderRadius: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  repoIcon: { width: 43, height: 43, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  repoTitle: { flex: 1, minWidth: 0 },
  repoOwner: { fontSize: 11, marginBottom: 3 },
  repoName: { fontSize: 17, fontWeight: '700', letterSpacing: -0.35 },
  visibility: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 7, borderWidth: 1, borderRadius: 6 },
  visibilityLabel: { fontSize: 10, fontWeight: '500' },
  description: { fontSize: 13, lineHeight: 20, marginTop: 13 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 15 },
  metadata: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  metaText: { fontSize: 12 },
  date: { marginLeft: 'auto', fontSize: 11 },
  empty: { textAlign: 'center', marginTop: 45, fontSize: 14 },
});

