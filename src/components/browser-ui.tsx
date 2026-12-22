import { useSettings } from '@/providers/settings-provider';
import { Image } from 'expo-image';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputProps, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DirectoryEntry } from '@/api/types';

// UI検証で使用するライト・ダークテーマ。
const palettes = {
  dark: {
    backdrop: '#0A1018', background: '#101822', surface: '#151F2C', raised: '#1A2735',
    text: '#E9EFF6', muted: '#99A9BC', subtle: '#708296', line: '#293747',
    accent: '#77B4F8', accentBg: '#183652', selected: '#203B56', folder: '#E2B365',
  },
  light: {
    backdrop: '#E5EBF0', background: '#F8FAFC', surface: '#FFFFFF', raised: '#EDF2F7',
    text: '#172535', muted: '#526478', subtle: '#65778C', line: '#DCE4EC',
    accent: '#1768B8', accentBg: '#E1EFFC', selected: '#E3F0FD', folder: '#A66B17',
  },
};
// 保存されたテーマ設定から共通の配色を取得する。
export function useBrowserTheme() {
  const { mode } = useSettings();
  return { mode, colors: palettes[mode] };
}

// 外部フォントに依存しないシンプルなSVGアイコンを使用する。
const icons = {
  repository: '<path d="M5 3h12a2 2 0 0 1 2 2v15H7a3 3 0 0 1-3-3V5a2 2 0 0 1 1-2Z"/><path d="M4 16h15M8 3v13M10 7h5"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
  refresh: '<path d="M20 8a8.5 8.5 0 1 0 .2 7.3M20 3v5h-5"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  forward: '<path d="m9.5 5 7 7-7 7"/>',
  folder: '<path d="M3 6.5h6l2 2H21v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5Z" fill="currentColor" stroke="none"/><path d="M3 11h18" stroke="white" stroke-opacity=".26"/>',
  file: '<path d="M5 3h9l5 5v13H5z"/><path d="M14 3v5h5M8 12h8M8 16h8"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7v10M18 7v2a5 5 0 0 1-5 5H6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
  public: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20.5 14.4A8.8 8.8 0 0 1 9.6 3.5 9 9 0 1 0 20.5 14.4Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/>',
  settings: '<path d="M9.5 3h5l.6 2.7 1.7.9 2.6-1 2 3.5-2 1.7v2.4l2 1.7-2 3.5-2.6-1-1.7.9-.6 2.7h-5l-.6-2.7-1.7-.9-2.6 1-2-3.5 2-1.7v-2.4l-2-1.7 2-3.5 2.6 1 1.7-.9z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
} as const;

export function Icon({ name, color, size = 22 }: { name: keyof typeof icons; color?: string; size?: number }) {
  const { colors } = useBrowserTheme();
  const tint = color ?? colors.muted;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="' + tint + '" fill="none" stroke="' + tint + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
  return <Image source={{ uri: 'data:image/svg+xml;base64,' + btoa(svg) }} style={{ width: size, height: size }} contentFit="contain" />;
}
// 画面の外枠はWebでもスマートフォンに近い幅で表示する。
export function BrowserPage({ children }: PropsWithChildren) {
  const { colors } = useBrowserTheme();
  return (
    <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={[styles.page, { backgroundColor: colors.background }]}>
        {children}
      </SafeAreaView>
    </View>
  );
}

// 共通の正方形アイコンボタン。操作の意味はアクセシビリティラベルで伝える。
export function IconButton({ name, label, onPress, active = false }: {
  name: keyof typeof icons;
  label: string;
  onPress?: () => void;
  active?: boolean;
}) {
  const { colors } = useBrowserTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress, selected: active }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, {
        borderColor: active ? colors.accent : colors.line,
        backgroundColor: active ? colors.accentBg : pressed ? colors.raised : colors.surface,
      }]}
    >
      <Icon name={name} size={20} color={active ? colors.accent : colors.muted} />
    </Pressable>
  );
}

export function SearchField({ value, onChangeText, placeholder }: Pick<TextInputProps, 'value' | 'onChangeText' | 'placeholder'>) {
  const { messages } = useSettings();
  const { colors } = useBrowserTheme();
  return (
    <View style={[styles.search, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <Icon name="search" size={20} color={colors.subtle} />
      <TextInput accessibilityLabel={placeholder} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.subtle} autoCapitalize="none" autoCorrect={false} style={[styles.input, { color: colors.text }]} />
      {!!value && (
        <Pressable accessibilityLabel={messages.clearSearch} accessibilityRole="button" onPress={() => onChangeText?.('')} hitSlop={8}>
          <Icon name="close" size={18} />
        </Pressable>
      )}
    </View>
  );
}

// 仮の言語バッジをファイル名と拡張子から判定する。
const fileKinds: Record<string, { label: string; color: string }> = {
  'package.json': { label: 'npm', color: '#E47373' },
  'tsconfig.json': { label: 'TS', color: '#73ACF5' },
  dockerfile: { label: 'DK', color: '#6ABDEA' },
  '.gitignore': { label: 'Git', color: '#F09979' },
  license: { label: 'LIC', color: '#E7B86B' },
  'test.ts': { label: 'TS', color: '#A1C785' },
  ts: { label: 'TS', color: '#73ACF5' },
  tsx: { label: 'RX', color: '#71CCE5' },
  js: { label: 'JS', color: '#E8CE74' },
  py: { label: 'PY', color: '#E8CE74' },
  swift: { label: 'SW', color: '#F48B67' },
  kt: { label: 'KT', color: '#BD92F5' },
  rs: { label: 'RS', color: '#E3A276' },
  html: { label: '<>', color: '#E88F72' },
  css: { label: 'CSS', color: '#B3A0F4' },
  json: { label: '{}', color: '#E9C96D' },
  yml: { label: 'YML', color: '#F29FAF' },
  yaml: { label: 'YML', color: '#F29FAF' },
  md: { label: 'MD', color: '#AABEF2' },
  sh: { label: '>_', color: '#9BD49A' },
};

export function FileIcon({ entry }: { entry: DirectoryEntry }) {
  const { mode, colors } = useBrowserTheme();
  if (entry.type === 'dir') return <Icon name="folder" color={colors.folder} size={25} />;
  const name = entry.name.toLowerCase();
  const parts = name.split('.');
  const kind = fileKinds[name] ?? fileKinds[parts.slice(-2).join('.')] ?? fileKinds[parts.at(-1) ?? ''];
  if (!kind) return <Icon name="file" size={23} />;
  return (
    <View style={[styles.fileBadge, { backgroundColor: mode === 'dark' ? kind.color + '26' : '#E7EDF4', borderColor: mode === 'dark' ? kind.color + '46' : '#CFD9E5' }]}>
      <Text style={[styles.fileBadgeLabel, { color: mode === 'dark' ? kind.color : '#344C69' }]}>{kind.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center' },
  page: { flex: 1, width: '100%', maxWidth: 540 },
  iconButton: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  search: { height: 46, borderRadius: 11, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12 },
  input: { flex: 1, fontSize: 14, paddingVertical: 9 },
  fileBadge: { width: 28, height: 25, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  fileBadgeLabel: { fontSize: 9, fontWeight: '800', letterSpacing: -0.25 },
});

