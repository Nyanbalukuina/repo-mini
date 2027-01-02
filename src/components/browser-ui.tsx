import { useSettings } from '@/providers/settings-provider';
import { Image } from 'expo-image';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// UI検証で使用するライト・ダークテーマ。
const palettes = {
  dark: {
    backdrop: '#0A1018', background: '#101822', surface: '#151F2C', raised: '#1A2735',
    text: '#E9EFF6', muted: '#99A9BC', subtle: '#708296', line: '#293747',
    accent: '#77B4F8', accentBg: '#183652', selected: '#203B56',
  },
  light: {
    backdrop: '#E5EBF0', background: '#F8FAFC', surface: '#FFFFFF', raised: '#EDF2F7',
    text: '#172535', muted: '#526478', subtle: '#65778C', line: '#DCE4EC',
    accent: '#1768B8', accentBg: '#E1EFFC', selected: '#E3F0FD',
  },
};
// 保存されたテーマ設定から共通の配色を取得する。
export function useBrowserTheme() {
  const { mode } = useSettings();
  return { mode, colors: palettes[mode] };
}

// 外部フォントに依存しないシンプルなSVGアイコンを使用する。
const icons = {
  // ファイル操作の線幅と座標を既存アイコンに合わせる。
  rename: '<path d="m4 15 12-12a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM14 5l5 5M14 21h7"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7"/>',
  move: '<path d="M11 20H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v2M11 16h11m-4-4 4 4-4 4"/>',
  folderPlus: '<path d="M4 20a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2zM9 13h6m-3-3v6"/>',
  filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 14h6m-3-3v6"/>',
  more: '<path stroke-width="3.5" d="M5 12h.01M12 12h.01M19 12h.01"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  repository: '<path d="M5 3h12a2 2 0 0 1 2 2v15H7a3 3 0 0 1-3-3V5a2 2 0 0 1 1-2Z"/><path d="M4 16h15M8 3v13M10 7h5"/>',
  refresh: '<path d="M20 8a8.5 8.5 0 1 0 .2 7.3M20 3v5h-5"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  forward: '<path d="m9.5 5 7 7-7 7"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7v10M18 7v2a5 5 0 0 1-5 5H6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
  public: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  moon: '<path d="M20.5 14.4A8.8 8.8 0 0 1 9.6 3.5 9 9 0 1 0 20.5 14.4Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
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

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center' },
  page: { flex: 1, width: '100%', maxWidth: 540 },
  iconButton: { width: 42, height: 42, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

