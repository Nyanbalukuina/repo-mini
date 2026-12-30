import { useChanges } from '@/providers/changes-provider';
import TextEditor from './TextEditor';
import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFileContent } from '@/api/github-queries';
import type { DirectoryEntry } from '@/api/types';
import { BrowserPage, IconButton, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';
import { QueryFeedback } from '@/components/query-feedback';
import CodeViewer from './CodeViewer';
import MarkdownPreview from './MarkdownPreview';

// 細かなスクロールでは表示を切り替えず、方向が定まってから追従する。
const hideThreshold = 20;
const revealThreshold = 8;
const markdownTabs = ['preview', 'source'] as const;
type MarkdownTab = typeof markdownTabs[number];

interface SelectedFileProps {
  revoked: boolean;
  repositoryId: string;
  branch: string;
  entry: DirectoryEntry | null;
  folder: string;
  onSaved: (entry: DirectoryEntry) => void;
  onClose: () => void;
}

// 同じモーダルで閲覧と編集を切り替え、Android の戻る操作も確認の対象にする。
export default function SelectedFile({ revoked, repositoryId, branch, folder, entry, onSaved, onClose }: SelectedFileProps) {
  const [draft, setDraft] = useState<string | null>(entry ? null : '');
  const editor = useRef<{ close: () => void }>(null);
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen"
      onRequestClose={() => { if (draft !== null) editor.current?.close(); else onClose(); }}>
      <SafeAreaProvider>
        <BrowserPage>
          {draft !== null ? (
            <TextEditor ref={editor} repositoryId={repositoryId} branch={branch} folder={folder} original={entry} initial={draft}
              onCancel={() => { if (entry && !revoked) setDraft(null); else onClose(); }}
              onSaved={saved => { if (revoked) return onClose(); onSaved(saved); setDraft(null); }} />
          ) : entry && (
            <FileContents repositoryId={repositoryId} branch={branch} entry={entry} onClose={onClose} onEdit={setDraft} />
          )}
        </BrowserPage>
      </SafeAreaProvider>
    </Modal>
  );
}

// 編集開始時に表示中の本文を複製し、取得済みの版を保持する。
function FileContents({ repositoryId, branch, entry, onClose, onEdit }: Pick<SelectedFileProps, 'repositoryId' | 'branch' | 'onClose'> & {
  entry: DirectoryEntry; onEdit: (text: string) => void;
}) {
  const { colors } = useBrowserTheme();
  const { messages } = useSettings();
  const { writable } = useChanges();
  const contentQuery = useFileContent(repositoryId, branch, entry);
  const isMarkdown = /\.(?:md|markdown)$/i.test(entry.name);
  const [mode, setMode] = useState<MarkdownTab>('preview');
  const [tabsHidden, setTabsHidden] = useState(false);
  const [tabBarHeight, setTabBarHeight] = useState(0);
  const [tabPosition] = useState(() => new Animated.Value(0));
  const [tabBarVisibility] = useState(() => new Animated.Value(1));
  // タブは自然な高さに保ち、本文の上余白とタブの移動量を同期する。
  const slide = useMemo(() => ({
    translateY: tabBarVisibility.interpolate({ inputRange: [0, 1], outputRange: [-tabBarHeight, 0] }),
    marginTop: tabBarVisibility.interpolate({ inputRange: [0, 1], outputRange: [0, tabBarHeight] }),
  }), [tabBarHeight, tabBarVisibility]);
  const scroll = useRef({ offset: 0, anchor: 0, hidden: false, expanding: false });
  const touch = useRef({ x: 0, y: 0 });
  const showPreview = isMarkdown && mode === 'preview';
  const content = contentQuery.data;
  const feedback = <QueryFeedback pending={contentQuery.isPending} error={contentQuery.error} onRetry={() => { void contentQuery.refetch(); }} />;

  // 選択背景を移動し、切り替え先のスクロール位置を先頭から追跡する。
  function changeTab(tab: MarkdownTab) {
    if (tab === mode) return;
    setMode(tab);
    scroll.current.offset = 0;
    scroll.current.anchor = 0;
    Animated.timing(tabPosition, { toValue: tab === 'preview' ? 0 : 1, duration: 210,
      easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }

  // 展開中のレイアウト変更を下スクロールと誤認して閉じ直さないようにする。
  const setCollapsed = useCallback((hidden: boolean) => {
    const state = scroll.current;
    if (hidden === state.hidden) return;
    state.hidden = hidden;
    state.expanding = !hidden;
    state.anchor = state.offset;
    setTabsHidden(hidden);
    Animated.timing(tabBarVisibility, { toValue: hidden ? 0 : 1, duration: 180,
      easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => {
      if (finished && !hidden) state.expanding = false;
    });
  }, [tabBarVisibility]);

  // 折り畳み時は最も深く読んだ位置からの戻り幅を測り、小さな揺れを無視する。
  const trackScroll = useCallback((offset: number, maxOffset: number) => {
    const state = scroll.current;
    const top = Math.max(0, Math.min(offset, maxOffset));
    state.offset = top;
    if (top <= 1 || state.expanding || maxOffset <= hideThreshold) {
      state.anchor = top;
      setCollapsed(false);
      return;
    }
    if (state.hidden) {
      // 本文の表示領域が広がって下端が移動した分は戻り幅に含めない。
      state.anchor = Math.min(maxOffset, Math.max(state.anchor, top));
      if (state.anchor - top >= revealThreshold) setCollapsed(false);
    } else {
      state.anchor = Math.min(state.anchor, top);
      if (tabBarHeight > 0 && top - state.anchor >= hideThreshold && maxOffset > tabBarHeight + hideThreshold) setCollapsed(true);
    }
  }, [setCollapsed, tabBarHeight]);

  return (
    <>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <FileIcon entry={entry} />
        <UiText style={[styles.name, { color: colors.text }]} numberOfLines={1} ellipsizeMode="tail">{entry.name}</UiText>
        {writable && content !== undefined && <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onEdit(content)}>
          <UiText style={{ color: colors.accent, fontWeight: '600' }}>{messages.editor.edit}</UiText>
        </Pressable>}
        <IconButton name="close" label={messages.closeFile} onPress={onClose} />
      </View>
      <View style={styles.viewport}>
        {/* 本文とは独立したレイヤーでタブ全体をヘッダーの下に出し入れする。 */}
        {isMarkdown && (
          <Animated.View
            onLayout={({ nativeEvent }) => {
              if (nativeEvent.layout.height > 0) setTabBarHeight(nativeEvent.layout.height);
            }}
            style={[styles.tabBar, { backgroundColor: colors.surface, borderBottomColor: colors.line,
              transform: [{ translateY: slide.translateY }] }]}
            pointerEvents={tabsHidden ? 'none' : 'auto'} accessibilityElementsHidden={tabsHidden} aria-hidden={tabsHidden}
            importantForAccessibility={tabsHidden ? 'no-hide-descendants' : 'auto'}>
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
          </Animated.View>
        )}
        {/* スクロール通知が途切れた場合も、指を下へ引く操作でタブを戻す。 */}
        <Animated.View style={[styles.scroll, isMarkdown && { marginTop: slide.marginTop }]}
          onTouchStart={isMarkdown ? ({ nativeEvent }) => {
            touch.current = { x: nativeEvent.pageX, y: nativeEvent.pageY };
          } : undefined}
          onTouchMove={isMarkdown ? ({ nativeEvent }) => {
            if (!scroll.current.hidden || nativeEvent.touches.length !== 1) return;
            const { pageX, pageY } = nativeEvent;
            const dy = pageY - touch.current.y;
            if (dy < 0) touch.current = { x: pageX, y: pageY };
            if (dy >= revealThreshold && dy > Math.abs(pageX - touch.current.x)) setCollapsed(false);
          } : undefined}>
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
        </Animated.View>
      </View>
    </>
  );
}

// ファイル名とタブを上部に固定し、本文だけを縦にスクロールさせる。
const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1 },
  name: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '600' },
  viewport: { flex: 1, overflow: 'hidden' },
  tabBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  tabs: { padding: 3, borderWidth: 1, borderRadius: 10 },
  tabTrack: { flexDirection: 'row' },
  tabIndicator: { position: 'absolute', width: '50%', top: 0, bottom: 0, borderRadius: 7 },
  tab: { flex: 1, minHeight: 44, padding: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 7 },
  tabLabel: { fontSize: 14, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: 16 },
  empty: { marginTop: 24, textAlign: 'center', fontSize: 13 },
});

