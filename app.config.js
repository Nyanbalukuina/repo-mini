const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// iOS・Android 共通の表示バージョンを VERSION から読み込む。
module.exports = ({ config }) => {
  const version = readFileSync(join(__dirname, 'VERSION'), 'utf8').trim();
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error('VERSION には 1.0.0 のように数字3組を指定してください。');
  }
  return { ...config, version };
};
