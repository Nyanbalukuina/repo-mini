import UiText from '@/components/UiText';
import { useSettings } from '@/providers/settings-provider';
import { useQuery } from '@tanstack/react-query';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fileContentQueryOptions } from '@/api/github-queries';
import type { DirectoryEntry } from '@/api/types';
import { BrowserPage, IconButton, useBrowserTheme } from '@/components/browser-ui';
import FileIcon from '@/components/FileIcon';
import { QueryFeedback } from '@/components/query-feedback';
import CodeViewer from './CodeViewer';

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
  const contentQuery = useQuery(fileContentQueryOptions(repositoryId, branch, entry?.path ?? '', visible));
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
              <ScrollView key={entry.path} style={styles.scroll} contentContainerStyle={styles.content}>
                <QueryFeedback pending={contentQuery.isPending} error={contentQuery.error} onRetry={() => { void contentQuery.refetch(); }} />
                {contentQuery.data === '' && <UiText style={[styles.empty, { color: colors.muted }]}>{messages.emptyFile}</UiText>}
                {!!contentQuery.data && <CodeViewer filename={entry.name} content={contentQuery.data} />}
              </ScrollView>
            </>
          )}
        </BrowserPage>
      </SafeAreaProvider>
    </Modal>
  );
}

// コンパクトなファイル名ヘッダーと本文のスクロール領域。
const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1 },
  name: { flex: 1, minWidth: 0, fontSize: 16, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: 16 },
  empty: { marginTop: 24, textAlign: 'center', fontSize: 13 },
});

