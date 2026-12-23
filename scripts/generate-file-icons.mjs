import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateManifest } from 'material-icon-theme';

// 公式の対応表から一覧表示に必要なアイコンを抽出する。
const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'node_modules', 'material-icon-theme');
const output = join(root, 'assets', 'material-icons');
const manifest = generateManifest();
const mappings = {
  fileNames: manifest.fileNames,
  fileExtensions: manifest.fileExtensions,
  file: manifest.file,
  folder: manifest.folder,
  light: {
    fileNames: manifest.light?.fileNames ?? {},
    fileExtensions: manifest.light?.fileExtensions ?? {},
  },
};

// 共通フォルダーとファイルのSVGのみを端末内で利用できる形式にまとめる。
const names = new Set([mappings.file, mappings.folder]);
for (const table of [mappings, mappings.light]) {
  for (const key of ['fileNames', 'fileExtensions']) {
    for (const icon of Object.values(table[key])) names.add(icon);
  }
}
const icons = Object.fromEntries([...names].sort().map((name) => {
  const filename = basename(manifest.iconDefinitions[name].iconPath);
  const svg = readFileSync(join(source, 'icons', filename), 'utf8').trim();
  return [name, name === mappings.folder ? svg.replace(/fill="#[\da-f]+"/gi, 'fill="currentColor"') : svg];
}));

// 生成データと公式ライセンスを同梱する。
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'mappings.json'), JSON.stringify(mappings, null, 2) + '\n');
writeFileSync(join(output, 'icons.json'), JSON.stringify(icons, null, 2) + '\n');
copyFileSync(join(source, 'LICENSE'), join(output, 'LICENSE'));
console.log(`Generated ${names.size} Material Icon Theme icons.`);
