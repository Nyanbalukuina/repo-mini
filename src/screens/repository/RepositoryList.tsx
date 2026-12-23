import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { StyleSheet, View } from 'react-native';
import type { Repository } from '@/api/types';
import { useBrowserTheme } from '@/components/browser-ui';
import RepositoryCard from './RepositoryCard';

interface RepositoryListProps {
  repositories: Repository[];
  showEmpty: boolean;
  onSelectRepository: (repositoryId: string) => void;
}

// リポジトリカードの一覧と検索結果が空の場合の表示を担当する。
export default function RepositoryList({ repositories, showEmpty, onSelectRepository }: RepositoryListProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <>
      <View style={styles.list}>
        {repositories.map((repository) => (
          <RepositoryCard key={repository.id} repository={repository} onPress={() => onSelectRepository(repository.id)} />
        ))}
      </View>
      {showEmpty && repositories.length === 0 && (
        <UiText style={[styles.empty, { color: colors.muted }]}>{messages.noRepositories}</UiText>
      )}
    </>
  );
}

// カード一覧と空の状態に適用するスタイル。
const styles = StyleSheet.create({
  list: { gap: 11 },
  empty: { textAlign: 'center', marginTop: 45, fontSize: 14 },
});

