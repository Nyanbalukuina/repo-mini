import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Repository } from '@/api/types';
import { Icon, useBrowserTheme } from '@/components/browser-ui';
import { RefreshButton } from '@/components/query-feedback';

// リポジトリ一覧で利用する公開範囲フィルター。
const filters = ['all', 'private', 'public'] as const;
export type Filter = typeof filters[number];

interface RepositoryFilterProps {
  repositories: Repository[];
  selectedRepositoryId: string | null;
  filter: Filter;
  count?: number;
  fetching: boolean;
  onRefresh: () => void;
  onChangeRepository: (repositoryId: string | null) => void;
  onChangeFilter: (value: Filter) => void;
}

// 取得済みリポジトリから選択し、公開範囲と組み合わせて絞り込む。
export default function RepositoryFilter({ repositories, selectedRepositoryId, filter, count, fetching, onChangeRepository, onChangeFilter, onRefresh }: RepositoryFilterProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const [expanded, setExpanded] = useState(false);
  const selected = repositories.find((repository) => repository.id === selectedRepositoryId);
  const options = [
    { id: null, label: messages.allRepositories },
    ...repositories.map((repository) => ({ id: repository.id, label: repository.owner + '/' + repository.name })),
  ];
  const isDisabled = repositories.length === 0;
  const selectedLabel = selected ? selected.owner + '/' + selected.name : options[0].label;

  // 選択した値を親画面へ通知し、ドロップダウンを閉じる。
  function chooseRepository(repositoryId: string | null) {
    onChangeRepository(repositoryId);
    setExpanded(false);
  }

  // 公開範囲を切り替える際は古い選択肢の表示を閉じる。
  function chooseFilter(value: Filter) {
    onChangeFilter(value);
    setExpanded(false);
  }

  return (
    <>
      <View style={styles.selectRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.selectRepository}
          accessibilityValue={{ text: selectedLabel }}
          accessibilityState={{ expanded: expanded && !isDisabled, disabled: isDisabled }}
          disabled={isDisabled}
          onPress={() => setExpanded((current) => !current)}
          style={[styles.select, { backgroundColor: colors.surface, borderColor: expanded && !isDisabled ? colors.accent : colors.line }]}
        >
          <Icon name="repository" size={19} color={colors.subtle} />
          <UiText style={[styles.selectText, { color: isDisabled ? colors.subtle : colors.text }]} numberOfLines={1}>{selectedLabel}</UiText>
          <View style={{ transform: [{ rotate: expanded && !isDisabled ? '-90deg' : '90deg' }] }}>
            <Icon name="forward" size={19} color={colors.subtle} />
          </View>
        </Pressable>
        <RefreshButton fetching={fetching} onPress={onRefresh} />
      </View>
      {expanded && !isDisabled && (
        <View style={[styles.dropdown, { borderColor: colors.line, backgroundColor: colors.surface }]}>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={styles.options}>
            {options.map((option) => {
              const isSelected = option.id === (selected?.id ?? null);
              return (
                <Pressable
                  key={option.id ?? 'all-repositories'}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => chooseRepository(option.id)}
                  style={({ pressed }) => [styles.option, { backgroundColor: isSelected ? colors.selected : pressed ? colors.raised : colors.surface, borderBottomColor: colors.line }]}
                >
                  <UiText style={[styles.optionText, { color: isSelected ? colors.accent : colors.text }]} numberOfLines={1}>{option.label}</UiText>
                  {isSelected && <UiText style={[styles.check, { color: colors.accent }]}>✓</UiText>}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === item }}
            onPress={() => chooseFilter(item)}
            style={[styles.filter, {
              backgroundColor: filter === item ? colors.accentBg : colors.surface,
              borderColor: filter === item ? colors.accent : colors.line,
            }]}
          >
            <UiText style={[styles.filterText, { color: filter === item ? colors.accent : colors.muted }]}>{messages[item]}</UiText>
          </Pressable>
        ))}
        {count !== undefined && <UiText style={[styles.count, { color: colors.subtle }]}>{messages.repositoryCount(count)}</UiText>}
      </View>
    </>
  );
}

// セレクトボックス、選択肢、公開範囲フィルターの表示スタイル。
const styles = StyleSheet.create({
  selectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  select: { flex: 1, minWidth: 0, height: 42, borderRadius: 11, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  selectText: { flex: 1, fontSize: 14, fontWeight: '500' },
  dropdown: { marginTop: 6, borderWidth: 1, borderRadius: 11, overflow: 'hidden' },
  options: { maxHeight: 240 },
  option: { minHeight: 45, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  optionText: { flex: 1, fontSize: 14 },
  check: { fontSize: 16, fontWeight: '700' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 10, marginBottom: 14 },
  count: { marginLeft: 'auto', fontSize: 13, fontWeight: '500' },
  filter: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 9, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: '600' },
});

