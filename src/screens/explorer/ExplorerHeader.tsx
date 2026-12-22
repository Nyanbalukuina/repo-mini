import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Repository } from '@/api/types';
import { Icon, IconButton, SearchField, useBrowserTheme } from '@/components/browser-ui';
import { useSettings } from '@/providers/settings-provider';

interface ExplorerHeaderProps {
  repository: Repository;
  segments: string[];
  query: string;
  onChangeQuery: (query: string) => void;
  onOpenDirectory: (path: string) => void;
  onBack: () => void;
}

// 共通アプリヘッダーの下にリポジトリとフォルダー操作欄を表示する。
export default function ExplorerHeader({ repository, segments, query, onChangeQuery, onOpenDirectory, onBack }: ExplorerHeaderProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <View style={styles.controls}>
      <View style={styles.repositoryRow}>
        <IconButton name="back" label={messages.back} onPress={onBack} />
        <View style={styles.repositoryTitle}>
          <Text style={[styles.owner, { color: colors.subtle }]}>{repository.owner}</Text>
          <Text style={[styles.repoName, { color: colors.text }]} numberOfLines={1}>{repository.name}</Text>
        </View>
        <View style={[styles.branch, { backgroundColor: colors.accentBg }]}>
          <Icon name="branch" color={colors.accent} size={16} />
          <Text style={[styles.branchLabel, { color: colors.accent }]}>{repository.default_branch}</Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.crumbs}>
        <Pressable accessibilityRole="button" accessibilityLabel={messages.rootFolder} onPress={() => onOpenDirectory('')} style={styles.crumb}>
          <Icon name="repository" size={17} color={segments.length ? colors.subtle : colors.accent} />
          <Text style={[styles.crumbText, { color: segments.length ? colors.muted : colors.accent }]}>{repository.name}</Text>
        </Pressable>
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;
          const segmentPath = segments.slice(0, index + 1).join('/');
          return (
            <View key={segmentPath} style={styles.crumb}>
              <Icon name="forward" color={colors.subtle} size={15} />
              <Pressable accessibilityRole="button" onPress={() => onOpenDirectory(segmentPath)}>
                <Text style={[styles.crumbText, { color: isLast ? colors.accent : colors.muted }]}>{segment}</Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
      <SearchField value={query} onChangeText={onChangeQuery} placeholder={messages.searchFolder} />
    </View>
  );
}

// リポジトリ情報と階層操作をコンパクトに配置する。
const styles = StyleSheet.create({
  controls: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14, gap: 12 },
  repositoryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  repositoryTitle: { flex: 1, minWidth: 0 },
  owner: { fontSize: 12, marginBottom: 2 },
  repoName: { fontSize: 19, fontWeight: '700', letterSpacing: -0.3 },
  branch: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  branchLabel: { fontSize: 12, fontWeight: '600' },
  crumbs: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  crumb: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  crumbText: { fontSize: 13, fontWeight: '600' },
});

