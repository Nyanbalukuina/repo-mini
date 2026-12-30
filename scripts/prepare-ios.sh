#!/bin/bash
# ローカルのツールを優先し、未導入の場合は通常の PATH から探す。
set -eu
cd "$(dirname "$0")/.."
export PATH="$PWD/.expo/node/bin:$PWD/.expo/build-tools/portable-ruby/3.4.5/bin:$PATH"
export COCOAPODS_DISABLE_STATS=true
command -v pod >/dev/null || { echo 'CocoaPods をインストールしてください。' >&2; exit 1; }

# 公開 Client ID の設定を値を表示せず確認する。
node -e 'require("@expo/env").load(process.cwd(), { silent: true }); if (!process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID?.trim()) { console.error("GitHub Client ID を .env.local に設定してください。"); process.exit(1); }'

# 既存の署名設定を残してネイティブプロジェクトと依存関係を更新する。
npx expo prebuild --platform ios --no-install
pod install --project-directory=ios
