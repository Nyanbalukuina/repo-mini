import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Repository } from '@/api/types';
import { Icon, IconButton, useBrowserTheme } from '@/components/browser-ui';
import { RefreshButton } from '@/components/query-feedback';

// リポジトリ一覧で利用する公開範囲フィルター。
const filters = ['all', 'private', 'public'] as const;
const relations = ['all', 'owned', 'collaborator', 'organization'] as const;
export type Relation = typeof relations[number];
export type Filter = typeof filters[number];

interface RepositoryFilterProps {
  repositories: Repository[];
  selectedRepositoryId: string | null;
  filter: Filter;
  relation: Relation;
  onRelation: (value: Relation) => void;
  count?: number;
  fetching: boolean;
  onRefresh: () => void;
  onChangeRepository: (repositoryId: string | null) => void;
  onChangeFilter: (value: Filter) => void;
}

// 取得済みリポジトリから選択し、公開範囲と組み合わせて絞り込む。
export default function RepositoryFilter({ repositories, selectedRepositoryId, filter, relation, onRelation, count, fetching, onChangeRepository, onChangeFilter, onRefresh }: RepositoryFilterProps) {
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
  const isDialogVisible = expanded && !isDisabled;

  // 閉じるボタン、背景タップ、Androidの戻る操作で共通の処理を使う。
  function closeDialog() {
    setExpanded(false);
  }

  // 選択した値を親画面へ通知してダイアログを閉じる。
  function chooseRepository(repositoryId: string | null) {
    onChangeRepository(repositoryId);
    closeDialog();
  }

  // 公開範囲を切り替える際は古い選択肢の表示を閉じる。
  function chooseFilter(value: Filter) {
    onChangeFilter(value);
    closeDialog();
  }

  return (
    <>
      <View style={styles.selectRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={messages.selectRepository}
          accessibilityValue={{ text: selectedLabel }}
          accessibilityState={{ expanded: isDialogVisible, disabled: isDisabled }}
          disabled={isDisabled}
          onPress={() => setExpanded(true)}
          style={[styles.select, { backgroundColor: colors.surface, borderColor: isDialogVisible ? colors.accent : colors.line }]}
        >
          <Icon name="repository" size={19} color={colors.subtle} />
          <UiText style={[styles.selectText, { color: isDisabled ? colors.subtle : colors.text }]} numberOfLines={1}>{selectedLabel}</UiText>
          <View style={{ transform: [{ rotate: isDialogVisible ? '-90deg' : '90deg' }] }}>
            <Icon name="forward" size={19} color={colors.subtle} />
          </View>
        </Pressable>
        <RefreshButton fetching={fetching} onPress={onRefresh} />
      </View>
      <View style={styles.filters}>
        {relations.map(item => (
          <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: relation === item }}
            onPress={() => onRelation(item)} style={[styles.filter, {
              backgroundColor: relation === item ? colors.accentBg : colors.surface,
              borderColor: relation === item ? colors.accent : colors.line,
            }]}>
            <UiText style={[styles.filterText, { color: relation === item ? colors.accent : colors.muted }]}>{messages[item]}</UiText>
          </Pressable>
        ))}
      </View>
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
      {/* 候補一覧を画面の上に重ね、背後のカード位置を保つ。 */}
      <Modal visible={isDialogVisible} transparent animationType="fade" onRequestClose={closeDialog}>
        <SafeAreaProvider>
          <Pressable accessible={false} onPress={closeDialog} style={[StyleSheet.absoluteFill, styles.scrim]} />
          <SafeAreaView pointerEvents="box-none" style={styles.dialogLayout}>
            <View accessibilityViewIsModal style={[styles.dialog, { borderColor: colors.line, backgroundColor: colors.surface }]}>
              <View style={[styles.dialogHeader, { borderBottomColor: colors.line }]}>
                <UiText accessibilityRole="header" style={[styles.dialogTitle, { color: colors.text }]}>{messages.selectRepository}</UiText>
                <IconButton name="close" label={messages.closeRepositorySelector} onPress={closeDialog} />
              </View>
              <ScrollView keyboardShouldPersistTaps="handled" style={styles.options}>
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
                      <UiText style={[styles.optionText, { color: isSelected ? colors.accent : colors.text }]}>{option.label}</UiText>
                      {isSelected && <Icon name="check" color={colors.accent} size={20} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </>
  );
}

// セレクトボックスと公開範囲フィルターの配置を保ち、ダイアログは中央に表示する。
const styles = StyleSheet.create({
  selectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  select: { flex: 1, minWidth: 0, height: 42, borderRadius: 11, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  selectText: { flex: 1, fontSize: 14, fontWeight: '500' },
  scrim: { backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  dialogLayout: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  dialog: { width: '100%', maxWidth: 460, maxHeight: '80%', borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  dialogHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  dialogTitle: { flex: 1, fontSize: 16, fontWeight: '600' },
  options: { flexGrow: 0, flexShrink: 1 },
  option: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  optionText: { flex: 1, fontSize: 14 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 6, marginBottom: 6 },
  count: { marginLeft: 'auto', fontSize: 13, fontWeight: '500' },
  filter: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 9, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: '600' },
});

