import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Repository } from '@/api/types';
import { Icon, SearchField, ThemeButton, useBrowserTheme } from '@/components/browser-ui';

interface ExplorerHeaderProps {
  repository: Repository;
  segments: string[];
  query: string;
  onChangeQuery: (query: string) => void;
  onOpenDirectory: (path: string) => void;
  onBack: () => void;
}

// リポジトリ情報、ブランチ、パンくずリスト、検索欄を表示する。
export default function ExplorerHeader({ repository, segments, query, onChangeQuery, onOpenDirectory, onBack }: ExplorerHeaderProps) {
  const { colors } = useBrowserTheme();
  return (
    <>
      <View style={[styles.header, { borderBottomColor: colors.line }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="戻る" onPress={onBack} style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Icon name="back" size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={[styles.owner, { color: colors.subtle }]}>{repository.owner}</Text>
          <Text style={[styles.repoName, { color: colors.text }]} numberOfLines={1}>{repository.name}</Text>
        </View>
        <ThemeButton />
      </View>
      <View style={styles.controls}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>エクスプローラー</Text>
          <View style={[styles.branch, { backgroundColor: colors.accentBg }]}>
            <Icon name="branch" color={colors.accent} size={16} />
            <Text style={[styles.branchLabel, { color: colors.accent }]}>{repository.default_branch}</Text>
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.crumbs}>
          <Pressable accessibilityRole="button" accessibilityLabel="ルートフォルダー" onPress={() => onOpenDirectory('')} style={styles.crumb}>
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
        <SearchField value={query} onChangeText={onChangeQuery} placeholder="このフォルダー内を検索" />
      </View>
    </>
  );
}

// エクスプローラーのヘッダーと操作欄のスタイル。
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
});

