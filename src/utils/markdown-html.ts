import { toHtml } from 'hast-util-to-html';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { toHast } from 'mdast-util-to-hast';
import { gfm } from 'micromark-extension-gfm';
import type { Language, ThemeMode, UiFontSize } from '@/providers/settings-provider';

interface MarkdownHtmlOptions {
  mode: ThemeMode;
  language: Language;
  uiFontSize: UiFontSize;
  codeFontSize: number;
  externalLinksInNewWindow: boolean;
}

// Webリンクを許可し、端末固有のスキームや相対パスは本文リンクとして開かない。
export function isMarkdownWebLink(url: string) {
  return /^https?:\/\/[^\s]+$/i.test(url);
}

// 画像を代替テキストに置き換え、Webリンクと文書内の脚注リンクを整える。
function preparePreviewNodes(node: ReturnType<typeof toHast>, externalLinksInNewWindow: boolean) {
  if (node.type === 'element' && node.tagName === 'img') {
    const { alt } = node.properties;
    node.tagName = 'span';
    node.properties = {};
    node.children = typeof alt === 'string' ? [{ type: 'text', value: alt }] : [];
  }
  if (node.type === 'element' && node.tagName === 'a') {
    const { href } = node.properties;
    if (typeof href === 'string' && isMarkdownWebLink(href)) {
      if (externalLinksInNewWindow) {
        node.properties.target = '_blank';
        node.properties.rel = ['noopener', 'noreferrer'];
      }
    } else if (typeof href !== 'string' || !href.startsWith('#')) {
      delete node.properties.href;
    }
  }
  if ('children' in node) {
    for (const child of node.children) preparePreviewNodes(child, externalLinksInNewWindow);
  }
}

// 表やタスクリストを含むGFMを解析し、Markdown由来の生HTMLを除いて文書を組み立てる。
export function renderMarkdownHtml(content: string, options: MarkdownHtmlOptions) {
  const { mode, language, uiFontSize, codeFontSize, externalLinksInNewWindow } = options;
  const markdown = fromMarkdown(content, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const document = toHast(markdown, {
    allowDangerousHtml: false,
    footnoteLabel: language === 'ja' ? '脚注' : 'Footnotes',
    footnoteBackLabel: language === 'ja' ? '本文に戻る' : 'Back to reference',
  });
  preparePreviewNodes(document, externalLinksInNewWindow);

  return `<!doctype html>
<html lang="${language}" data-theme="${mode}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <style>
    :root { --body-size: ${bodyFontSizes[uiFontSize]}px; --code-size: ${codeFontSize}px; }
    ${previewStyles}
  </style>
</head>
<body><main class="markdown-body">${toHtml(document)}</main></body>
</html>`;
}

// WebViewとブラウザのフレームで、読み込み直後から同じ背景色を使う。
export const markdownBackgrounds: Record<ThemeMode, string> = { light: '#ffffff', dark: '#0d1117' };
const bodyFontSizes: Record<UiFontSize, number> = { small: 14, standard: 16, large: 19 };

// PrimerのMarkdown表示を参考に、見出し・表・コードの余白と配色をそろえる。
const previewStyles = `
  :root {
    color-scheme: light;
    --canvas: ${markdownBackgrounds.light};
    --fg: #1f2328;
    --muted: #59636e;
    --border: #d1d9e0;
    --subtle-border: #d1d9e0b3;
    --raised: #f6f8fa;
    --inline-code: #818b981f;
    --link: #0969da;
  }
  :root[data-theme="dark"] {
    color-scheme: dark;
    --canvas: ${markdownBackgrounds.dark};
    --fg: #f0f6fc;
    --muted: #9198a1;
    --border: #3d444d;
    --subtle-border: #3d444db3;
    --raised: #151b23;
    --inline-code: #656c7633;
    --link: #4493f8;
  }
  *, *::before, *::after { box-sizing: border-box; }
  body {
    margin: 0;
    color: var(--fg);
    background: var(--canvas);
    font: var(--body-size)/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    -webkit-text-size-adjust: 100%;
  }
  .markdown-body { max-width: 880px; margin: 0 auto; padding: clamp(16px, 4vw, 32px); overflow-wrap: anywhere; }
  .markdown-body > :first-child { margin-top: 0; }
  .markdown-body > :last-child { margin-bottom: 0; }
  .markdown-body :is(h1, h2, h3, h4, h5, h6) { margin: 24px 0 16px; font-weight: 600; line-height: 1.25; }
  .markdown-body :is(h1, h2) { padding-bottom: .3em; border-bottom: 1px solid var(--subtle-border); }
  h1 { font-size: 2em; }
  h2 { font-size: 1.5em; }
  h3 { font-size: 1.25em; }
  h4 { font-size: 1em; }
  h5 { font-size: .875em; }
  h6 { font-size: .85em; color: var(--muted); }
  p, ul, ol, blockquote, pre, table { margin: 0 0 16px; }
  a[href] { color: var(--link); text-decoration: underline; text-underline-offset: .12em; }
  hr { height: .25em; margin: 24px 0; border: 0; border-radius: 2px; background: var(--border); }
  blockquote { padding: 0 1em; color: var(--muted); border-left: .25em solid var(--border); }
  blockquote > :last-child { margin-bottom: 0; }
  ul, ol { padding-left: 2em; }
  li + li { margin-top: .25em; }
  li > :is(ul, ol) { margin-bottom: 0; }
  .task-list-item { list-style: none; }
  .task-list-item input { margin: 0 .4em .25em -1.4em; vertical-align: middle; accent-color: var(--link); }
  code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  code { padding: .2em .4em; border-radius: 6px; background: var(--inline-code); font-size: .85em; }
  pre { padding: 16px; overflow: auto; border-radius: 6px; background: var(--raised); font-size: var(--code-size); }
  pre code { padding: 0; background: transparent; font-size: inherit; white-space: pre; }
  table { display: block; width: max-content; max-width: 100%; overflow: auto; border-collapse: collapse; }
  th, td { padding: 6px 13px; border: 1px solid var(--border); }
  th { font-weight: 600; }
  tr:nth-child(even) { background: var(--raised); }
  .footnotes { border-top: 1px solid var(--subtle-border); color: var(--muted); font-size: .875em; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
`;
