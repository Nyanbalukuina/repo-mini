import { useChanges } from '@/providers/changes-provider';
import UiText from '@/components/UiText';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { DirectoryEntry, Repository } from '@/api/types';
import { Icon, IconButton, useBrowserTheme } from '@/components/browser-ui';
import { RefreshButton } from '@/components/query-feedback';
import { useSettings } from '@/providers/settings-provider';

interface ExplorerHeaderProps {
  repository: Repository;
  segments: string[];
  entries?: DirectoryEntry[];
  fetching: boolean;
  onCreate?: () => void;
  onRefresh: () => void;
  onOpenDirectory: (path: string) => void;
  onBack: () => void;
}

// 共通アプリヘッダーの下にリポジトリとフォルダー操作欄を表示する。
export default function ExplorerHeader({ repository, segments, entries, fetching, onCreate, onRefresh, onOpenDirectory, onBack }: ExplorerHeaderProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  // 新規ファイルを含めた表示中の項目数を示す。
  const { items } = useChanges();
  const paths = new Set(entries?.map(entry => entry.path));
  for (const { entry } of items) {
    if (entry.path.split('/').slice(0, -1).join('/') === segments.join('/')) paths.add(entry.path);
  }
  const itemCount = entries ? paths.size : undefined;
  return (
    <>
      <View style={styles.repositoryRow}>
        <IconButton name="back" label={messages.back} onPress={onBack} />
        <UiText style={[styles.repoName, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">{repository.name}</UiText>
        <View style={[styles.branch, { backgroundColor: colors.accentBg }]}>
          <Icon name="branch" color={colors.accent} size={16} />
          <UiText style={[styles.branchLabel, { color: colors.accent }]} numberOfLines={1}>{repository.default_branch}</UiText>
        </View>
        {/* 閲覧中のフォルダーで新しいテキストファイルを作成する。 */}
        {onCreate && <Pressable accessibilityRole="button" accessibilityLabel={messages.editor.create} onPress={onCreate} hitSlop={6}>
          <UiText style={{ color: colors.accent, fontSize: 26 }}>＋</UiText>
        </Pressable>}
        <RefreshButton fetching={fetching} onPress={onRefresh} />
      </View>
      <View style={[styles.pathRow, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pathScroll} contentContainerStyle={styles.crumbs}>
          <Pressable accessibilityRole="button" accessibilityLabel={messages.rootFolder} onPress={() => onOpenDirectory('')} style={styles.crumb}>
            <Icon name="repository" size={17} color={segments.length ? colors.subtle : colors.accent} />
            <UiText style={[styles.crumbText, { color: segments.length ? colors.muted : colors.accent }]}>/</UiText>
          </Pressable>
          {segments.map((segment, index) => {
            const isLast = index === segments.length - 1;
            const segmentPath = segments.slice(0, index + 1).join('/');
            // 新規ファイルを含めた表示中の項目数を示す。
  const { items } = useChanges();
  const paths = new Set(entries?.map(entry => entry.path));
  for (const { entry } of items) {
    if (entry.path.split('/').slice(0, -1).join('/') === segments.join('/')) paths.add(entry.path);
  }
  const itemCount = entries ? paths.size : undefined;
  return (
              <View key={segmentPath} style={styles.crumb}>
                <Icon name="forward" color={colors.subtle} size={15} />
                <Pressable accessibilityRole="button" onPress={() => onOpenDirectory(segmentPath)}>
                  <UiText style={[styles.crumbText, { color: isLast ? colors.accent : colors.muted }]}>{segment}</UiText>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
        {itemCount !== undefined && <UiText style={[styles.itemCount, { color: colors.subtle }]}>{messages.itemCount(itemCount)}</UiText>}
      </View>
    </>
  );
}

// リポジトリ情報と階層操作をコンパクトに配置する。
const styles = StyleSheet.create({
  repositoryRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  repoName: { flex: 1, minWidth: 0, fontSize: 17, fontWeight: '700' },
  pathRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1 },
  pathScroll: { flex: 1, minWidth: 0 },
  branch: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '30%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  branchLabel: { flexShrink: 1, fontSize: 12, fontWeight: '600' },
  crumbs: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  crumb: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  crumbText: { fontSize: 13, fontWeight: '600' },
  itemCount: { fontSize: 12, fontWeight: '600' },
});

