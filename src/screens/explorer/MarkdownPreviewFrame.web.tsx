import { useEffect, useRef, type CSSProperties } from 'react';
import type { MarkdownPreviewFrameProps } from './MarkdownPreviewFrame';
import { markdownBackgrounds } from '@/utils/markdown-html';

// Web版でも同じHTMLを隔離したフレームで表示する。
export default function MarkdownPreviewFrame({ html, title, mode, onScroll }: MarkdownPreviewFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  // フレームはスクリプトを実行せず、親画面が読み込み後のスクロール位置を受け取る。
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let document: Document | null = null;

    function reportScroll() {
      const root = document?.scrollingElement;
      if (root) onScroll(root.scrollTop, Math.max(0, root.scrollHeight - root.clientHeight));
    }

    // srcDocの変更で文書が入れ替わっても、新しい文書のスクロールを監視する。
    function observeDocument() {
      document?.removeEventListener('scroll', reportScroll);
      document = frame?.contentDocument ?? null;
      document?.addEventListener('scroll', reportScroll, { passive: true });
      reportScroll();
    }

    observeDocument();
    frame.addEventListener('load', observeDocument);
    return () => {
      frame.removeEventListener('load', observeDocument);
      document?.removeEventListener('scroll', reportScroll);
    };
  }, [onScroll]);

  return (
    <iframe ref={frameRef} title={title} srcDoc={html} sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      style={{ ...frameStyle, backgroundColor: markdownBackgrounds[mode] }} />
  );
}

// 狭い画面でもフレーム内で本文をスクロールできるようにする。
const frameStyle: CSSProperties = { flex: 1, width: '100%', minHeight: 0, border: 0 };
