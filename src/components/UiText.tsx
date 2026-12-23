import { StyleSheet, Text, type TextProps } from 'react-native';
import { useSettings, type UiFontSize } from '@/providers/settings-provider';

// 標準サイズを基準に、UIの文字サイズと行間を段階的に調整する。
const scales: Record<UiFontSize, number> = { small: 0.85, standard: 1, large: 1.2 };

export default function UiText({ style, ...props }: TextProps) {
  const { uiFontSize } = useSettings();
  const scale = scales[uiFontSize];
  const base = StyleSheet.flatten(style);
  const fontSize = Math.round((base?.fontSize ?? 14) * scale);
  const lineHeight = base?.lineHeight === undefined ? undefined : Math.round(base.lineHeight * scale);
  return <Text {...props} style={[style, scale !== 1 && { fontSize, lineHeight }]} />;
}
