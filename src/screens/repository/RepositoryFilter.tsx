import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SearchField, useBrowserTheme } from '@/components/browser-ui';

// リポジトリ一覧で利用する公開範囲フィルター。
const filters = [
  { value: 'all', label: 'すべて' },
  { value: 'private', label: 'Private' },
  { value: 'public', label: 'Public' },
] as const;
export type Filter = typeof filters[number]['value'];

interface RepositoryFilterProps {
  query: string;
  filter: Filter;
  onChangeQuery: (value: string) => void;
  onChangeFilter: (value: Filter) => void;
}

// 検索入力と公開範囲の選択を親画面へ通知する。
export default function RepositoryFilter({ query, filter, onChangeQuery, onChangeFilter }: RepositoryFilterProps) {
  const { colors } = useBrowserTheme();
  return (
    <>
      <SearchField value={query} onChangeText={onChangeQuery} placeholder="リポジトリを検索" />
      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable
            key={item.value}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === item.value }}
            onPress={() => onChangeFilter(item.value)}
            style={[styles.filter, {
              backgroundColor: filter === item.value ? colors.accentBg : colors.surface,
              borderColor: filter === item.value ? colors.accent : colors.line,
            }]}
          >
            <Text style={[styles.filterText, { color: filter === item.value ? colors.accent : colors.muted }]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

// フィルターボタンの表示スタイル。
const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 22 },
  filter: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 9, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: '600' },
});

