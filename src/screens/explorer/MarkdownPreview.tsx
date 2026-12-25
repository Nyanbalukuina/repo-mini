import { useMemo } from 'react';
import { Linking, Platform } from 'react-native';
import { useSettings } from '@/providers/settings-provider';
import { isMarkdownWebLink, renderMarkdownHtml } from '@/utils/markdown-html';
import MarkdownPreviewFrame from './MarkdownPreviewFrame';

// テーマと文字サイズを反映したHTMLを、端末に応じた表示領域へ渡す。
// iOS・Androidの実機では未検証のため、画面幅などによってプレビューの表示が崩れる可能性がある。
export default function MarkdownPreview({ content, onScroll }: { content: string; onScroll: (offset: number, maxOffset: number) => void }) {
  const { mode, language, uiFontSize, codeFontSize, messages } = useSettings();
  const html = useMemo(() => renderMarkdownHtml(content, {
    mode, language, uiFontSize, codeFontSize, externalLinksInNewWindow: Platform.OS === 'web',
  }), [content, mode, language, uiFontSize, codeFontSize]);

  // WebView内では本文と脚注を表示し、Webリンクは外部ブラウザで開く。
  function allowNavigation(url: string) {
    if (url === 'about:blank' || url.startsWith('about:blank#')) return true;
    if (isMarkdownWebLink(url)) void Linking.openURL(url).catch(() => undefined);
    return false;
  }

  return <MarkdownPreviewFrame html={html} title={messages.markdownPreview} mode={mode} allowNavigation={allowNavigation} onScroll={onScroll} />;
}
