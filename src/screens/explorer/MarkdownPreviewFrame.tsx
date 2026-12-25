import { useMemo } from 'react';
import { StyleSheet, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { WebView } from 'react-native-webview';
import type { ThemeMode } from '@/providers/settings-provider';
import { markdownBackgrounds } from '@/utils/markdown-html';

export interface MarkdownPreviewFrameProps {
  html: string;
  title: string;
  mode: ThemeMode;
  allowNavigation: (url: string) => boolean;
  onScroll: (offset: number, maxOffset: number) => void;
}

// iOSとAndroidのWebViewでは、生成した文書だけを読み込んで本文をスクロールする。
export default function MarkdownPreviewFrame({ html, title, mode, allowNavigation, onScroll }: MarkdownPreviewFrameProps) {
  const source = useMemo(() => ({ html }), [html]);
  return (
    <WebView
      accessibilityLabel={title}
      source={source}
      style={[styles.frame, { backgroundColor: markdownBackgrounds[mode] }]}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={({ url }) => allowNavigation(url)}
      onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) =>
        onScroll(contentOffset.y, Math.max(0, contentSize.height - layoutMeasurement.height))}
      javaScriptEnabled={false}
      domStorageEnabled={false}
      mixedContentMode="never"
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      allowsLinkPreview={false}
      dataDetectorTypes="none"
    />
  );
}

// ヘッダーとタブの下に残る領域を本文に割り当てる。
const styles = StyleSheet.create({ frame: { flex: 1 } });
