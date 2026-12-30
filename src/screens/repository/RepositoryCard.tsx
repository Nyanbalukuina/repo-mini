import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Repository } from '@/api/types';
import { Icon, useBrowserTheme } from '@/components/browser-ui';

// リポジトリの主要言語を表す色。
const languageColors: Record<string, string> = { Markdown: '#8D98FF', TypeScript: '#579DDE', Python: '#E0BC58' };

// 1件分のリポジトリ情報をカード形式で表示する。
export default function RepositoryCard({ repository, onPress }: { repository: Repository; onPress: () => void }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const date = repository.updated_at.slice(0, 10).replaceAll('-', '/');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={messages.openRepository(repository.name)}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { borderColor: colors.line, backgroundColor: pressed ? colors.raised : colors.surface }]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.repoIcon, { backgroundColor: colors.accentBg }]}>
          <Icon name="repository" color={colors.accent} size={24} />
        </View>
        <View style={styles.repoTitle}>
          <UiText style={[styles.repoOwner, { color: colors.subtle }]}>{repository.owner}</UiText>
          <UiText style={[styles.repoName, { color: colors.text }]} numberOfLines={1}>{repository.name}</UiText>
        </View>
        <View style={[styles.visibility, { borderColor: colors.line }]}>
          <Icon name={repository.private ? 'lock' : 'public'} size={13} color={colors.muted} />
          <UiText style={[styles.visibilityLabel, { color: colors.muted }]}>{repository.private ? messages.private : messages.public}</UiText>
        </View>
        <Icon name="forward" color={colors.subtle} size={18} />
      </View>
      {!repository.writable && <View style={[styles.visibility, { alignSelf: 'flex-start', borderColor: colors.line }]}>
        <UiText style={[styles.visibilityLabel, { color: colors.muted }]}>{messages.readOnly}</UiText>
      </View>}
      <UiText style={[styles.description, { color: colors.muted }]}>{repository.description}</UiText>
      <View style={styles.cardFooter}>
        <View style={styles.metadata}>
          <View style={[styles.dot, { backgroundColor: languageColors[repository.language] ?? colors.accent }]} />
          <UiText style={[styles.metaText, { color: colors.muted }]}>{repository.language || messages.unknownLanguage}</UiText>
        </View>
        <View style={styles.metadata}>
          <Icon name="branch" size={15} color={colors.subtle} />
          <UiText style={[styles.metaText, { color: colors.muted }]}>{repository.default_branch}</UiText>
        </View>
        <UiText style={[styles.date, { color: colors.subtle }]}>{date}</UiText>
      </View>
    </Pressable>
  );
}

// リポジトリカードの表示スタイル。
const styles = StyleSheet.create({
  card: { padding: 15, borderWidth: 1, borderRadius: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  repoIcon: { width: 43, height: 43, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  repoTitle: { flex: 1, minWidth: 0 },
  repoOwner: { fontSize: 11, marginBottom: 3 },
  repoName: { fontSize: 17, fontWeight: '700', letterSpacing: -0.35 },
  visibility: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 7, borderWidth: 1, borderRadius: 6 },
  visibilityLabel: { fontSize: 10, fontWeight: '500' },
  description: { fontSize: 13, lineHeight: 20, marginTop: 13 },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginTop: 15 },
  metadata: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  metaText: { fontSize: 12 },
  date: { marginLeft: 'auto', fontSize: 11 },
});

