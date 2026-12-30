// React
import { useState } from 'react';
import { useSettings } from '@/providers/settings-provider';
import AccessLinks from './AccessLinks';
import { Button, ScrollView, StyleSheet } from 'react-native';
// api
import { useRepositories } from '@/api/github-queries';
// screens
import RepositoryFilter, { type Filter, type Relation } from './RepositoryFilter';
import RepositoryList from './RepositoryList';
// components
import { BrowserPage } from '@/components/browser-ui';
import AppHeader from '@/components/AppHeader';
import { QueryFeedback } from '@/components/query-feedback';

// リポジトリ一覧画面の状態管理と画面構成を担当する。
export default function RepositoryMain({ onSelectRepository, onOpenSettings }: { onSelectRepository: (repositoryId: string) => void; onOpenSettings: () => void }) {
  const [selectedRepositoryId, setSelectedRepositoryId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const { messages } = useSettings();
  const [relation, setRelation] = useState<Relation>('all');
  const repositoryQuery = useRepositories();

  // キャッシュされたデータを公開範囲で絞り込み、セレクトボックスの選択肢にする。
  const availableRepositories = (repositoryQuery.data?.repositories ?? []).filter(
    (repo) => (relation === 'all' || repo[relation]) && (filter === 'all' || repo.private === (filter === 'private'))
  );
  const selectedRepository = availableRepositories.find((repo) => repo.id === selectedRepositoryId);
  const repositories = selectedRepository ? [selectedRepository] : availableRepositories;

  // 公開範囲の変更で選択結果が矛盾しないよう、対象外の選択だけを解除する。
  function changeFilter(value: Filter) {
    setFilter(value);
    if (selectedRepository && value !== 'all' && selectedRepository.private !== (value === 'private')) {
      setSelectedRepositoryId(null);
    }
  }

  // 手動更新と再試行では同じ取得処理を呼び出す。
  function refresh() {
    void repositoryQuery.refetch();
  }

  return (
    <BrowserPage>
      <AppHeader onOpenSettings={onOpenSettings} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <RepositoryFilter
          repositories={availableRepositories}
          selectedRepositoryId={selectedRepository?.id ?? null}
          relation={relation}
          onRelation={value => { setRelation(value); setSelectedRepositoryId(null); }}
          filter={filter}
          onChangeRepository={setSelectedRepositoryId}
          onChangeFilter={changeFilter}
          count={repositoryQuery.data === undefined ? undefined : repositories.length}
          fetching={repositoryQuery.isFetching}
          onRefresh={refresh}
        />
        <QueryFeedback pending={repositoryQuery.isPending} error={repositoryQuery.error} onRetry={refresh} />
        {repositoryQuery.isSuccess && !repositoryQuery.data.repositories.length ? <AccessLinks /> : (
          <RepositoryList repositories={repositories} showEmpty={repositoryQuery.isSuccess} onSelectRepository={onSelectRepository} />
        )}
        {repositoryQuery.isSuccess && repositoryQuery.data.repositories.length > 0 && !repositories.length &&
          <Button title={messages.resetFilters} onPress={() => { setFilter('all'); setRelation('all'); setSelectedRepositoryId(null); }} />}
      </ScrollView>
    </BrowserPage>
  );
}

// 画面本体のレイアウトを管理する。
const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32 },
});

