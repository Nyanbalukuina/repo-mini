import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { TokenStream } from 'prismjs';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useBrowserTheme } from '@/components/browser-ui';
import { useSettings } from '@/providers/settings-provider';
import { tokenizeCode } from '@/utils/code-highlighting';

// ライト・ダークモードそれぞれの構文カラーを定義する。
const syntaxColors: Record<'light' | 'dark', Record<string, string>> = {
  light: {
    comment: '#58714A', prolog: '#58714A', doctype: '#58714A', cdata: '#58714A',
    keyword: '#8734A0', boolean: '#005FB8', number: '#096C44', constant: '#005FB8',
    string: '#A32A28', char: '#A32A28', 'attr-value': '#A32A28', regex: '#A32A28',
    function: '#795714', 'class-name': '#006D78', builtin: '#006D78', property: '#005A9E',
    tag: '#A31515', 'attr-name': '#795714', operator: '#53677C', punctuation: '#53677C',
    selector: '#8734A0', important: '#A32A28', symbol: '#096C44', variable: '#005A9E',
  },
  dark: {
    comment: '#89A77A', prolog: '#89A77A', doctype: '#89A77A', cdata: '#89A77A',
    keyword: '#C792EA', boolean: '#82AAFF', number: '#B5CEA8', constant: '#82AAFF',
    string: '#CE9178', char: '#CE9178', 'attr-value': '#CE9178', regex: '#CE9178',
    function: '#DCDCAA', 'class-name': '#4EC9B0', builtin: '#4EC9B0', property: '#9CDCFE',
    tag: '#F48771', 'attr-name': '#DCDCAA', operator: '#B5C5D6', punctuation: '#B5C5D6',
    selector: '#C792EA', important: '#F48771', symbol: '#B5CEA8', variable: '#9CDCFE',
  },
};

// PrismのトークンをHTML化せず、入れ子のテキストで安全に描画する。
function renderTokens(stream: TokenStream, palette: Record<string, string>): ReactNode {
  if (typeof stream === 'string') return stream;
  const tokens = Array.isArray(stream) ? stream : [stream];
  return tokens.map((token, index) => {
    if (typeof token === 'string') return token;
    const aliases = typeof token.alias === 'string' ? [token.alias] : token.alias ?? [];
    const category = [token.type, ...aliases].find((name) => Object.hasOwn(palette, name));
    const color = category ? palette[category] : undefined;
    return <Text key={index} style={color ? { color } : undefined}>{renderTokens(token.content, palette)}</Text>;
  });
}

// 行番号を左に固定し、コード本文を横スクロールできるようにする。
export default function CodeViewer({ filename, content }: { filename: string; content: string }) {
  const { mode, colors } = useBrowserTheme();
  const { codeFontSize } = useSettings();
  const typography = { fontSize: codeFontSize, lineHeight: Math.round(codeFontSize * 22 / 14) };
  const code = content.replace(/\r\n?/g, '\n');
  const tokens = useMemo(() => tokenizeCode(filename, code), [filename, code]);
  const lineNumbers = useMemo(() => code.split('\n').map((_, index) => index + 1).join('\n'), [code]);
  return (
    <View style={styles.row}>
      <View style={[styles.gutter, { borderRightColor: colors.line }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={[styles.code, typography, styles.lineNumbers, { color: colors.subtle }]}>{lineNumbers}</Text>
      </View>
      <ScrollView horizontal nestedScrollEnabled style={styles.horizontal} contentContainerStyle={styles.source}>
        <Text selectable style={[styles.code, typography, { color: colors.text }]}>{renderTokens(tokens, syntaxColors[mode])}</Text>
      </ScrollView>
    </View>
  );
}

// 等幅フォントと同じ行間で本文と行番号の位置を揃える。
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  gutter: { borderRightWidth: StyleSheet.hairlineWidth, paddingRight: 10, minWidth: 28 },
  lineNumbers: { textAlign: 'right' },
  horizontal: { flex: 1, minWidth: 0 },
  source: { paddingLeft: 12 },
  code: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), includeFontPadding: false },
});
