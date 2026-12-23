import type { DirectoryEntry } from '@/api/types';
import { useSettings } from '@/providers/settings-provider';
import { SvgXml } from 'react-native-svg';
import mappings from '@/assets/material-icons/mappings.json';
import icons from '@/assets/material-icons/icons.json';

type IconMap = Record<string, string>;

// ライトテーマ専用アイコンがあれば優先して取得する。
function findIcon(name: string, base: IconMap, light: IconMap, isLight: boolean) {
  if (isLight && Object.hasOwn(light, name)) return light[name];
  return Object.hasOwn(base, name) ? base[name] : undefined;
}

// 専用ファイル名、長い拡張子の順でアイコンを判定する。
function getIconName(entry: Pick<DirectoryEntry, 'name' | 'type'>, isLight: boolean) {
  const name = entry.name.toLowerCase();
  const light = mappings.light;
  const fileIcon = findIcon(name, mappings.fileNames, light.fileNames, isLight);
  if (fileIcon) return fileIcon;
  const parts = name.split('.');
  for (let index = 1; index < parts.length; index++) {
    const extension = parts.slice(index).join('.');
    const icon = findIcon(extension, mappings.fileExtensions, light.fileExtensions, isLight);
    if (icon) return icon;
  }
  return mappings.file;
}

// フォルダーと親階層にはテーマに応じた単色の共通アイコンを表示する。
export default function FileIcon({ entry }: { entry?: Pick<DirectoryEntry, 'name' | 'type'> }) {
  const { mode } = useSettings();
  const iconData: IconMap = icons;
  if (!entry || entry.type === 'dir') {
    const color = mode === 'light' ? '#666666' : '#B0B0B0';
    return <SvgXml xml={iconData[mappings.folder]} color={color} width={25} height={25} />;
  }
  const name = getIconName(entry, mode === 'light');
  return <SvgXml xml={iconData[name] ?? iconData[mappings.file]} width={25} height={25} />;
}
