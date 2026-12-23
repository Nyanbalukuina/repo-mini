import Prism from 'prismjs';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-swift';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-csharp';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-docker';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-ignore';
import 'prismjs/components/prism-makefile';
import 'prismjs/components/prism-ini';
import 'prismjs/components/prism-toml';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-scss';

// ブラウザーでも自動HTML描画を行わず、トークン解析のみを利用する。
Prism.manual = true;

// ファイル名と拡張子から端末内に同梱した言語定義を選択する。
const fileLanguages: Record<string, string> = {
  dockerfile: 'docker', makefile: 'makefile', '.gitignore': 'ignore', '.dockerignore': 'ignore',
  '.bashrc': 'bash', '.bash_profile': 'bash', '.zshrc': 'bash',
};
const extensionLanguages: Record<string, string> = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'jsx',
  ts: 'typescript', mts: 'typescript', cts: 'typescript', tsx: 'tsx',
  py: 'python', pyw: 'python', swift: 'swift', java: 'java', kt: 'kotlin', kts: 'kotlin',
  c: 'c', h: 'c', cpp: 'cpp', cxx: 'cpp', cc: 'cpp', hpp: 'cpp', hxx: 'cpp',
  cs: 'csharp', go: 'go', rs: 'rust', html: 'markup', htm: 'markup', xml: 'markup', svg: 'markup',
  css: 'css', scss: 'scss', json: 'json', jsonc: 'json', yaml: 'yaml', yml: 'yaml',
  sh: 'bash', bash: 'bash', zsh: 'bash', dockerfile: 'docker', md: 'markdown', markdown: 'markdown',
  ini: 'ini', toml: 'toml', sql: 'sql',
};

// ファイル全体を解析して、複数行の文字列やコメントも正しく色分けする。
export function tokenizeCode(filename: string, code: string): Prism.TokenStream {
  const name = filename.toLowerCase();
  const extension = name.includes('.') ? name.split('.').pop() ?? '' : '';
  const language = Object.hasOwn(fileLanguages, name) ? fileLanguages[name]
    : Object.hasOwn(extensionLanguages, extension) ? extensionLanguages[extension] : undefined;
  const grammar = language ? Prism.languages[language] : undefined;
  if (!grammar) return code;
  return Prism.tokenize(code, grammar);
}
