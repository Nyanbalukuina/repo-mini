import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fileContentQueryOptions } from '@/api/github-queries';
import type { DirectoryEntry } from '@/api/types';
import { BrowserPage, IconButton, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';
import { QueryFeedback } from '@/components/query-feedback';
import CodeViewer from './CodeViewer';
import MarkdownPreview from './MarkdownPreview';

// 細かなスクロールでは表示を切り替えず、方向が定まってから追従する。
const scrollThreshold = 20;
const markdownTabs = ['preview', 'source'] as const;
type MarkdownTab = typeof markdownTabs[number];

interface SelectedFileProps {
  repositoryId: string;
  branch: string;
  entry: DirectoryEntry | null;
  visible: boolean;
  onClose: () => void;
}

// 選択したファイルを下からスライドする全画面モーダルで閲覧する。
export default function SelectedFile({ repositoryId, branch, entry, visible, onClose }: SelectedFileProps) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  return (
    <Modal visible={visible && entry !== null} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaProvider>
        <BrowserPage>
          {entry && (
            <>
              <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
                <FileIcon entry={entry} />
                <UiText style={[styles.name, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">{entry.name}</UiText>
                <IconButton name="close" label={messages.closeFile} onPress={onClose} />
              </View>
              <FileContents key={JSON.stringify([repositoryId, branch, entry.path, visible])}
                repositoryId={repositoryId} branch={branch} entry={entry} visible={visible} />
            </>
          )}
        </BrowserPage>
      </SafeAreaProvider>
    </Modal>
  );
}

// Markdownを開き直すたびにプレビューから表示し、取得済みの本文を両タブで共有する。
function FileContents({ repositoryId, branch, entry, visible }: Omit<SelectedFileProps, 'entry' | 'onClose'> & { entry: DirectoryEntry }) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const contentQuery = useQuery(fileContentQueryOptions(repositoryId, branch, entry.path, visible));
  const isMarkdown = /\.(?:md|markdown)$/i.test(entry.name);
  const [mode, setMode] = useState<MarkdownTab>('preview');
  const [tabsHidden, setTabsHidden] = useState(false);
  const [tabBarHeight, setTabBarHeight] = useState(0);
  const [tabPosition] = useState(() => new Animated.Value(0));
  const [tabBarVisibility] = useState(() => new Animated.Value(1));
  const scroll = useRef({ offset: 0, travel: 0, tabsHidden: false });
  const showPreview = isMarkdown && mode === 'preview';
  const content = contentQuery.data;
  const feedback = <QueryFeedback pending={contentQuery.isPending} error={contentQuery.error} onRetry={() => { void contentQuery.refetch(); }} />;

  // 選択背景を移動し、切り替え先のスクロール位置を先頭から追跡する。
  function changeTab(tab: MarkdownTab) {
    if (tab === mode) return;
    setMode(tab);
    scroll.current.offset = 0;
    scroll.current.travel = 0;
    Animated.timing(tabPosition, { toValue: tab === 'preview' ? 0 : 1, duration: 210,
      easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }

  // 下へ読み進めると折りたたみ、上向きの操作や本文の先頭で表示する。
  const trackScroll = useCallback((offset: number, maxOffset: number) => {
    const state = scroll.current;
    const top = Math.max(0, Math.min(offset, maxOffset));
    // 下端の位置がバーの折りたたみで変わった場合は上スクロールとして扱わない。
    const delta = top - Math.min(state.offset, maxOffset);
    state.offset = top;
    if (delta !== 0) state.travel = Math.sign(delta) === Math.sign(state.travel) ? state.travel + delta : delta;

    const hidden = state.tabsHidden
      ? top > 1 && state.travel > -scrollThreshold
      : state.travel >= scrollThreshold && maxOffset > tabBarHeight + scrollThreshold;
    if (hidden === state.tabsHidden) return;

    state.tabsHidden = hidden;
    state.travel = 0;
    setTabsHidden(hidden);
    Animated.timing(tabBarVisibility, { toValue: hidden ? 0 : 1, duration: 180,
      easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [tabBarHeight, tabBarVisibility]);

  return (
    <>
      {isMarkdown && (
        <Animated.View style={[styles.tabBarClip, tabBarHeight > 0 && { height: tabBarVisibility.interpolate({ inputRange: [0, 1], outputRange: [0, tabBarHeight] }) }]}
          pointerEvents={tabsHidden ? 'none' : 'auto'} accessibilityElementsHidden={tabsHidden} aria-hidden={tabsHidden}
          importantForAccessibility={tabsHidden ? 'no-hide-descendants' : 'auto'}>
          <View onLayout={({ nativeEvent }) => setTabBarHeight(nativeEvent.layout.height)}
            style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
            <View accessibilityRole="tablist" style={[styles.tabs, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <View style={styles.tabTrack}>
                <Animated.View pointerEvents="none" style={[styles.tabIndicator, { backgroundColor: colors.accentBg,
                  left: tabPosition.interpolate({ inputRange: [0, 1], outputRange: ['0%', '50%'] }) }]} />
                {markdownTabs.map((tab) => (
                  <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: mode === tab }}
                    disabled={tabsHidden} onPress={() => changeTab(tab)} style={styles.tab}>
                    <UiText style={[styles.tabLabel, { color: mode === tab ? colors.accent : colors.muted }]}>
                      {tab === 'preview' ? messages.markdownPreview : messages.markdownSource}
                    </UiText>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </Animated.View>
      )}
      {/* プレビューはWebView内でスクロールし、ソースや取得状態は既存の表示を使う。 */}
      {showPreview && content ? (
        <>
          {feedback}
          <MarkdownPreview content={content} onScroll={trackScroll} />
        </>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} scrollEventThrottle={16}
          onScroll={isMarkdown ? ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) =>
            trackScroll(contentOffset.y, Math.max(0, contentSize.height - layoutMeasurement.height)) : undefined}>
          {feedback}
          {content === '' && <UiText style={[styles.empty, { color: colors.muted }]}>{messages.emptyFile}</UiText>}
          {!!content && <CodeViewer filename={entry.name} content={content} />}
        </ScrollView>
      )}
    </>
  );
}

// ファイル名とタブを上部に固定し、本文だけを縦にスクロールさせる。
const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1 },
  name: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '600' },
  tabBarClip: { flexShrink: 0, overflow: 'hidden' },
  tabBar: { flexShrink: 0, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  tabs: { padding: 3, borderWidth: 1, borderRadius: 10 },
  tabTrack: { flexDirection: 'row' },
  tabIndicator: { position: 'absolute', width: '50%', top: 0, bottom: 0, borderRadius: 7 },
  tab: { flex: 1, minHeight: 44, padding: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  tabLabel: { fontSize: 14, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: 16 },
  empty: { marginTop: 24, textAlign: 'center', fontSize: 13 },
});

