// APIから取得した情報を画面で扱うための共通型。
export interface Repository {
  id: string;
  owner: string;
  name: string;
  description: string;
  private: boolean;
  default_branch: string;
  language: string;
  updated_at: string;
}

export interface DirectoryEntry {
  name: string;
  path: string;
  type: 'dir' | 'file';
  size: number;
  sha: string;
}

