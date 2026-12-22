// UI検証用の架空のGitHubデータ。実際のユーザー情報やリポジトリ本文は使用しない。
export interface MockRepository {
  id: string;
  owner: string;
  name: string;
  description: string;
  private: boolean;
  default_branch: string;
  language: string;
  updated_at: string;
}

export interface MockDirectoryEntry {
  name: string;
  path: string;
  type: 'dir' | 'file';
  size: number;
  sha: string;
}

// リポジトリ一覧画面で利用する基本情報。
export const mockRepositories: MockRepository[] = [
  {
    "id": "demo/mynote",
    "owner": "demo",
    "name": "mynote",
    "description": "外出先で読み書きするメモと計画",
    "private": true,
    "default_branch": "main",
    "language": "Markdown",
    "updated_at": "2026-12-22T01:00:00Z"
  },
  {
    "id": "demo/mobile-client",
    "owner": "demo",
    "name": "mobile-client",
    "description": "多言語コード表示を試すサンプル",
    "private": false,
    "default_branch": "main",
    "language": "TypeScript",
    "updated_at": "2026-12-21T09:00:00Z"
  },
  {
    "id": "demo/snippets",
    "owner": "demo",
    "name": "snippets",
    "description": "よく使うコードのサンプル集",
    "private": true,
    "default_branch": "main",
    "language": "Python",
    "updated_at": "2026-12-19T08:00:00Z"
  }
];

// フォルダーの一覧情報。ファイル本文は別のデータとして保持する。
const directoryEntries: Record<string, Record<string, MockDirectoryEntry[]>> = {
  "demo/mynote": {
    "": [
      {
        "name": "アプリアイデア",
        "path": "アプリアイデア",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000002"
      },
      {
        "name": "計画",
        "path": "計画",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000007"
      },
      {
        "name": "調べもの",
        "path": "調べもの",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000005"
      },
      {
        "name": ".gitignore",
        "path": ".gitignore",
        "type": "file",
        "size": 29,
        "sha": "000000000000000000000000000000000000000a"
      },
      {
        "name": "README.md",
        "path": "README.md",
        "type": "file",
        "size": 399,
        "sha": "0000000000000000000000000000000000000001"
      },
      {
        "name": "メモ.txt",
        "path": "メモ.txt",
        "type": "file",
        "size": 44,
        "sha": "0000000000000000000000000000000000000009"
      }
    ],
    "アプリアイデア": [
      {
        "name": "GitHubモバイルクライアント.md",
        "path": "アプリアイデア/GitHubモバイルクライアント.md",
        "type": "file",
        "size": 222,
        "sha": "0000000000000000000000000000000000000003"
      },
      {
        "name": "画面構成.md",
        "path": "アプリアイデア/画面構成.md",
        "type": "file",
        "size": 121,
        "sha": "0000000000000000000000000000000000000004"
      }
    ],
    "調べもの": [
      {
        "name": "React Native.md",
        "path": "調べもの/React Native.md",
        "type": "file",
        "size": 115,
        "sha": "0000000000000000000000000000000000000006"
      }
    ],
    "計画": [
      {
        "name": "TODO.md",
        "path": "計画/TODO.md",
        "type": "file",
        "size": 91,
        "sha": "0000000000000000000000000000000000000008"
      }
    ]
  },
  "demo/mobile-client": {
    "": [
      {
        "name": ".github",
        "path": ".github",
        "type": "dir",
        "size": 0,
        "sha": "000000000000000000000000000000000000001e"
      },
      {
        "name": "examples",
        "path": "examples",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000016"
      },
      {
        "name": "scripts",
        "path": "scripts",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000014"
      },
      {
        "name": "src",
        "path": "src",
        "type": "dir",
        "size": 0,
        "sha": "000000000000000000000000000000000000000e"
      },
      {
        "name": "web",
        "path": "web",
        "type": "dir",
        "size": 0,
        "sha": "000000000000000000000000000000000000001a"
      },
      {
        "name": ".gitignore",
        "path": ".gitignore",
        "type": "file",
        "size": 20,
        "sha": "0000000000000000000000000000000000000021"
      },
      {
        "name": "Dockerfile",
        "path": "Dockerfile",
        "type": "file",
        "size": 71,
        "sha": "000000000000000000000000000000000000001d"
      },
      {
        "name": "LICENSE",
        "path": "LICENSE",
        "type": "file",
        "size": 37,
        "sha": "0000000000000000000000000000000000000022"
      },
      {
        "name": "package.json",
        "path": "package.json",
        "type": "file",
        "size": 76,
        "sha": "000000000000000000000000000000000000000c"
      },
      {
        "name": "README.md",
        "path": "README.md",
        "type": "file",
        "size": 99,
        "sha": "000000000000000000000000000000000000000b"
      },
      {
        "name": "tsconfig.json",
        "path": "tsconfig.json",
        "type": "file",
        "size": 74,
        "sha": "000000000000000000000000000000000000000d"
      }
    ],
    "src": [
      {
        "name": "utils",
        "path": "src/utils",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000010"
      },
      {
        "name": "app.tsx",
        "path": "src/app.tsx",
        "type": "file",
        "size": 169,
        "sha": "000000000000000000000000000000000000000f"
      },
      {
        "name": "index.js",
        "path": "src/index.js",
        "type": "file",
        "size": 84,
        "sha": "0000000000000000000000000000000000000013"
      }
    ],
    "src/utils": [
      {
        "name": "format.test.ts",
        "path": "src/utils/format.test.ts",
        "type": "file",
        "size": 93,
        "sha": "0000000000000000000000000000000000000012"
      },
      {
        "name": "format.ts",
        "path": "src/utils/format.ts",
        "type": "file",
        "size": 89,
        "sha": "0000000000000000000000000000000000000011"
      }
    ],
    "scripts": [
      {
        "name": "example.py",
        "path": "scripts/example.py",
        "type": "file",
        "size": 119,
        "sha": "0000000000000000000000000000000000000015"
      }
    ],
    "examples": [
      {
        "name": "Main.kt",
        "path": "examples/Main.kt",
        "type": "file",
        "size": 71,
        "sha": "0000000000000000000000000000000000000018"
      },
      {
        "name": "main.rs",
        "path": "examples/main.rs",
        "type": "file",
        "size": 73,
        "sha": "0000000000000000000000000000000000000019"
      },
      {
        "name": "main.swift",
        "path": "examples/main.swift",
        "type": "file",
        "size": 113,
        "sha": "0000000000000000000000000000000000000017"
      }
    ],
    "web": [
      {
        "name": "index.html",
        "path": "web/index.html",
        "type": "file",
        "size": 117,
        "sha": "000000000000000000000000000000000000001b"
      },
      {
        "name": "style.css",
        "path": "web/style.css",
        "type": "file",
        "size": 77,
        "sha": "000000000000000000000000000000000000001c"
      }
    ],
    ".github": [
      {
        "name": "workflows",
        "path": ".github/workflows",
        "type": "dir",
        "size": 0,
        "sha": "000000000000000000000000000000000000001f"
      }
    ],
    ".github/workflows": [
      {
        "name": "ci.yml",
        "path": ".github/workflows/ci.yml",
        "type": "file",
        "size": 136,
        "sha": "0000000000000000000000000000000000000020"
      }
    ]
  },
  "demo/snippets": {
    "": [
      {
        "name": "config",
        "path": "config",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000028"
      },
      {
        "name": "python",
        "path": "python",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000024"
      },
      {
        "name": "shell",
        "path": "shell",
        "type": "dir",
        "size": 0,
        "sha": "0000000000000000000000000000000000000026"
      },
      {
        "name": "notes.md",
        "path": "notes.md",
        "type": "file",
        "size": 68,
        "sha": "000000000000000000000000000000000000002a"
      },
      {
        "name": "README.md",
        "path": "README.md",
        "type": "file",
        "size": 73,
        "sha": "0000000000000000000000000000000000000023"
      }
    ],
    "python": [
      {
        "name": "hello.py",
        "path": "python/hello.py",
        "type": "file",
        "size": 61,
        "sha": "0000000000000000000000000000000000000025"
      }
    ],
    "shell": [
      {
        "name": "check.sh",
        "path": "shell/check.sh",
        "type": "file",
        "size": 55,
        "sha": "0000000000000000000000000000000000000027"
      }
    ],
    "config": [
      {
        "name": "settings.yaml",
        "path": "config/settings.yaml",
        "type": "file",
        "size": 55,
        "sha": "0000000000000000000000000000000000000029"
      }
    ]
  }
};

// 選択されたファイルの本文を取得するためのサンプル。SHAは検証用の識別子。
const fileContents: Record<string, Record<string, string>> = {
  "demo/mynote": {
    "README.md": "# mynote\n\n個人メモを管理するサンプルリポジトリです。\n\n## タスク\n\n- [x] アプリの仕様整理\n- [ ] UIデザインの検証\n- [ ] Markdown編集画面の確認\n\n> これはUI検証用の仮データです。\n\n| 項目 | 状態 |\n| --- | --- |\n| 認証 | 準備中 |\n| ファイル閲覧 | 検証予定 |\n\n```ts\nconst project = 'RepoMini UI';\nconsole.log(project);\n```\n",
    "アプリアイデア/GitHubモバイルクライアント.md": "# GitHubモバイルクライアント\n\n## 目的\n\nスマートフォンからGitHub上のメモやコードを手軽に閲覧する。\n\n## MVP\n\n- [ ] ファイル一覧\n- [ ] コードの色分け\n- [ ] Markdownの編集\n",
    "アプリアイデア/画面構成.md": "# 画面構成\n\n1. リポジトリ一覧\n2. ファイルエクスプローラー\n3. Markdown・コード閲覧\n4. 設定\n",
    "調べもの/React Native.md": "# React Native\n\nExpoを利用してiOS・AndroidのUIを共通化する。\n\n## 参考\n\n- [Expo](https://expo.dev/)\n",
    "計画/TODO.md": "# TODO\n\n- [x] 仕様書を整理する\n- [ ] UIを作成する\n- [ ] 実機で検証する\n",
    "メモ.txt": "2026-12-22\nUIデザインを検討する。\n",
    ".gitignore": "node_modules/\n.env\n.DS_Store\n"
  },
  "demo/mobile-client": {
    "README.md": "# Mobile Client\n\nコード閲覧とアイコン表示を確認するためのサンプルです。\n",
    "package.json": "{\n  \"name\": \"mobile-client-demo\",\n  \"version\": \"1.0.0\",\n  \"private\": true\n}\n",
    "tsconfig.json": "{\n  \"compilerOptions\": {\n    \"strict\": true,\n    \"target\": \"ES2022\"\n  }\n}\n",
    "src/app.tsx": "import { Text, View } from 'react-native';\n\nexport function App() {\n  const title = 'RepoMini';\n  return (\n    <View>\n      <Text>{title}</Text>\n    </View>\n  );\n}\n",
    "src/utils/format.ts": "export function formatName(name: string): string {\n  return name.trim().toUpperCase();\n}\n",
    "src/utils/format.test.ts": "import { formatName } from './format';\n\nconsole.assert(formatName(' github ') === 'GITHUB');\n",
    "src/index.js": "function greet(name) {\n  return `Hello, ${name}!`;\n}\n\nconsole.log(greet('GitHub'));\n",
    "scripts/example.py": "def greet(name: str) -> str:\n    # サンプルの挨拶を返す\n    return f\"Hello, {name}!\"\n\nprint(greet(\"GitHub\"))\n",
    "examples/main.swift": "import Foundation\n\nfunc greet(_ name: String) -> String {\n    return \"Hello, \\(name)!\"\n}\n\nprint(greet(\"GitHub\"))\n",
    "examples/Main.kt": "fun main() {\n    val message = \"Hello, GitHub!\"\n    println(message)\n}\n",
    "examples/main.rs": "fn main() {\n    let name = \"GitHub\";\n    println!(\"Hello, {}!\", name);\n}\n",
    "web/index.html": "<!doctype html>\n<html lang=\"ja\">\n  <head><title>UI Demo</title></head>\n  <body><h1>RepoMini</h1></body>\n</html>\n",
    "web/style.css": "body {\n  background: #10151d;\n  color: #eef2f6;\n  font-family: sans-serif;\n}\n",
    "Dockerfile": "FROM node:24-alpine\nWORKDIR /app\nCOPY . .\nCMD [\"node\", \"src/index.js\"]\n",
    ".github/workflows/ci.yml": "name: CI\non: [push]\njobs:\n  checks:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: echo \"UI demo\"\n",
    ".gitignore": "node_modules/\ndist/\n",
    "LICENSE": "MIT License\n\nUI preview sample only.\n"
  },
  "demo/snippets": {
    "README.md": "# Snippets\n\n短いコードを保存するためのサンプルです。\n",
    "python/hello.py": "for name in ['GitHub', 'Expo']:\n    print(f'Hello, {name}!')\n",
    "shell/check.sh": "#!/usr/bin/env sh\nprintf '%s\\n' 'Ready for UI preview'\n",
    "config/settings.yaml": "theme: dark\neditor:\n  fontSize: 14\n  lineNumbers: true\n",
    "notes.md": "# コードメモ\n\nシンタックスハイライトの確認用。\n"
  }
};

// 指定されたフォルダー直下の情報のみ返す。
export function listMockDirectory(repositoryId: string, directoryPath = ''): MockDirectoryEntry[] {
  return directoryEntries[repositoryId]?.[directoryPath] ?? [];
}

// 開いたファイルの本文のみ返す。存在しない場合はundefinedを返す。
export function getMockFileContent(repositoryId: string, path: string): string | undefined {
  return fileContents[repositoryId]?.[path];
}

