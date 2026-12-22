import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BrowserPage, FileIcon, Icon, SearchField, ThemeButton, useBrowserTheme } from '@/components/browser-ui';
import { directoryQueryOptions, repositoriesQueryOptions } from '@/api/github-queries';
import type { DirectoryEntry } from '@/api/types';
import { QueryFeedback, RefreshButton } from '@/components/query-feedback';
import { useQuery } from '@tanstack/react-query';

// 選んだ階層にあるメタデータだけを表示する。
export default function ExplorerScreen() {
  const { colors } = useBrowserTheme();
  const { repositoryId, path = '' } = useLocalSearchParams<{ repositoryId?: string; path?: string }>();
  const repositoryQuery = useQuery(repositoriesQueryOptions);
  const repository = repositoryQuery.data?.find((repo) => repo.id === repositoryId);
  // フォルダー別の取得結果をキャッシュし、選択中のファイルは現在の一覧から取得する。
  const directoryQuery = useQuery(directoryQueryOptions(repositoryId ?? '', repository?.default_branch ?? '', path));
  const [query, setQuery] = useState('');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const segments = path ? path.split('/') : [];
  const entries = directoryQuery.data ?? [];
  const selection = entries.find((entry) => entry.path === selectedPath);
  const visible = entries.filter((entry) => entry.name.toLowerCase().includes(query.trim().toLowerCase()));

  // パンくずと戻るボタンは同じフォルダー移動処理を使用する。
  function openDirectory(nextPath: string) {
    setQuery('');
    setSelectedPath(null);
    router.setParams({ path: nextPath });
  }
  function goBack() {
    if (segments.length > 0) {
      openDirectory(segments.slice(0, -1).join('/'));
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  // ディープリンクなどで一覧が未取得の場合も読み込み・エラー状態を表示する。
  if (!repository) {
    return (
      <BrowserPage>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.missing}><Text style={{ color: colors.accent }}>リポジトリ一覧へ戻る</Text></Pressable>
        <QueryFeedback pending={repositoryQuery.isPending} error={repositoryQuery.error} onRetry={() => { void repositoryQuery.refetch(); }} />
        {repositoryQuery.isSuccess && <Text style={[styles.empty, { color: colors.muted }]}>リポジトリが見つかりません</Text>}
      </BrowserPage>
    );
  }

  function selectEntry(entry: DirectoryEntry) {
    if (entry.type === 'dir') openDirectory(entry.path);
    else setSelectedPath(entry.path);
  }

  return (
    <BrowserPage>
      <View style={[styles.header, { borderBottomColor: colors.line }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="戻る" onPress={goBack} style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.line }]}><Icon name="back" size={24} color={colors.text} /></Pressable>
        <View style={styles.headerTitle}>
          <Text style={[styles.owner, { color: colors.subtle }]}>{repository.owner}</Text>
          <Text style={[styles.repoName, { color: colors.text }]} numberOfLines={1}>{repository.name}</Text>
        </View>
        <ThemeButton />
      </View>
      <View style={styles.controls}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>エクスプローラー</Text>
          <View style={[styles.branch, { backgroundColor: colors.accentBg }]}><Icon name="branch" color={colors.accent} size={16} /><Text style={[styles.branchLabel, { color: colors.accent }]}>{repository.default_branch}</Text></View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.crumbs}>
          <Pressable accessibilityRole="button" accessibilityLabel="ルートフォルダー" onPress={() => openDirectory('')} style={styles.crumb}><Icon name="repository" size={17} color={segments.length ? colors.subtle : colors.accent} /><Text style={[styles.crumbText, { color: segments.length ? colors.muted : colors.accent }]}>{repository.name}</Text></Pressable>
          {segments.map((segment, index) => {
            const isLast = index === segments.length - 1;
            return <View key={segments.slice(0, index + 1).join('/')} style={styles.crumb}><Icon name="forward" color={colors.subtle} size={15} /><Pressable accessibilityRole="button" onPress={() => openDirectory(segments.slice(0, index + 1).join('/'))}><Text style={[styles.crumbText, { color: isLast ? colors.accent : colors.muted }]}>{segment}</Text></Pressable></View>;
          })}
        </ScrollView>
        <SearchField value={query} onChangeText={setQuery} placeholder="このフォルダー内を検索" />
      </View>
      <View style={[styles.listHeading, { borderTopColor: colors.line, borderBottomColor: colors.line, backgroundColor: colors.surface }]}>
        <Text style={[styles.column, { color: colors.muted }]}>名前</Text>
        <View style={styles.listActions}>{directoryQuery.data && <Text style={[styles.column, { color: colors.subtle }]}>{visible.length} 項目</Text>}<RefreshButton fetching={directoryQuery.isFetching} onPress={() => { void directoryQuery.refetch(); }} /></View>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.rows} keyboardShouldPersistTaps="handled">
        <QueryFeedback pending={directoryQuery.isPending} error={directoryQuery.error} onRetry={() => { void directoryQuery.refetch(); }} />
        {visible.map((entry) => {
          const selected = entry.path === selection?.path;
          return (
            <Pressable key={entry.path} accessibilityRole="button" accessibilityLabel={entry.name + (entry.type === 'dir' ? ' フォルダーを開く' : ' ファイルを選択')} accessibilityState={{ selected }} onPress={() => selectEntry(entry)} style={({ pressed }) => [styles.row, { borderBottomColor: colors.line, backgroundColor: selected ? colors.selected : pressed ? colors.raised : colors.background }]}>
              <View style={styles.iconWrap}><FileIcon entry={entry} /></View>
              <Text numberOfLines={1} style={[styles.entryName, { color: selected ? colors.accent : colors.text }]}>{entry.name}</Text>
              {entry.type === 'dir' ? <Icon name="forward" size={18} color={colors.subtle} /> : <Text style={[styles.size, { color: colors.subtle }]}>{entry.size < 1024 ? entry.size + ' B' : (entry.size / 1024).toFixed(1) + ' KB'}</Text>}
            </Pressable>
          );
        })}
        {directoryQuery.isSuccess && visible.length === 0 && <Text style={[styles.empty, { color: colors.muted }]}>表示できるファイルがありません</Text>}
      </ScrollView>
      {selection && (
        <View style={[styles.selection, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <FileIcon entry={selection} />
          <View style={styles.selectionText}><Text style={[styles.selectedName, { color: colors.text }]} numberOfLines={1}>{selection.name}</Text><Text style={[styles.selectedPath, { color: colors.muted }]} numberOfLines={1}>{selection.path} · {selection.size} B</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="選択を解除" onPress={() => setSelectedPath(null)} hitSlop={10}><Icon name="close" size={20} /></Pressable>
        </View>
      )}
    </BrowserPage>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 42, height: 42, borderRadius: 11, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, minWidth: 0 },
  owner: { fontSize: 12, marginBottom: 2 },
  repoName: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  controls: { paddingHorizontal: 20, paddingTop: 26, paddingBottom: 20, gap: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 23, fontWeight: '700', letterSpacing: -0.65, flex: 1 },
  branch: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  branchLabel: { fontSize: 12, fontWeight: '600' },
  crumbs: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  crumb: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  crumbText: { fontSize: 13, fontWeight: '600' },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1 },
  listActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  column: { fontSize: 12, fontWeight: '600' },
  scroll: { flex: 1 },
  rows: { paddingHorizontal: 20, paddingBottom: 20 },
  row: { minHeight: 55, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 5 },
  iconWrap: { width: 32, alignItems: 'center' },
  entryName: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '500' },
  size: { fontSize: 12 },
  empty: { marginTop: 40, textAlign: 'center', fontSize: 13 },
  selection: { marginHorizontal: 20, marginTop: 8, marginBottom: 12, borderWidth: 1, borderRadius: 12, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  selectionText: { flex: 1, minWidth: 0 },
  selectedName: { fontWeight: '600', fontSize: 14 },
  selectedPath: { marginTop: 3, fontSize: 12 },
  missing: { padding: 24 },
});

