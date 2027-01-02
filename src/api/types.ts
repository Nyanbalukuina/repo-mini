// GitHub REST APIが返すリポジトリ情報のうち、一覧取得で利用するフィールド。
export interface GithubRepository {
  id: number;
  permissions?: { pull?: boolean; push?: boolean };
  archived?: boolean;
  disabled?: boolean;
  full_name: string;
  name: string;
  owner: {
    login: string;
    id: number;
    avatar_url: string;
    type: string;
  };
  private: boolean;
  description: string | null;
  language: string | null;
  default_branch: string;
  updated_at: string;
}

// GitHub Appのインストール単位のリポジトリ一覧レスポンス。
export interface GithubInstallationRepositoriesResponse {
  total_count: number;
  repositories: GithubRepository[];
}

// APIから取得した情報を画面で扱うための共通型。
export interface Repository {
  owned: boolean;
  collaborator: boolean;
  organization: boolean;
  writable: boolean;
  githubId: number;
  id: string;
  owner: string;
  name: string;
  description: string;
  private: boolean;
  default_branch: string;
  language: string;
  updated_at: string;
}

// 削除を取り消した時に編集内容も戻せるよう、本文と削除予定を別々に保持する。
export interface PendingChange {
  // 移動前のファイルと新規フォルダーの印を端末にも保存する。
  source?: DirectoryEntry;
  folderMarker?: boolean;
  entry: DirectoryEntry;
  text?: string;
  deleted: boolean;
}

export interface DirectoryEntry {
  name: string;
  path: string;
  type: 'dir' | 'file';
  size: number;
  sha: string;
}

