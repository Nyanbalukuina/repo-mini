import { router } from 'expo-router';
import RepositoryMain from '@/screens/repository/main';

// TOP画面としてリポジトリ一覧を表示し、選択時の画面遷移を管理する。
export default function Index() {
  return (
    <RepositoryMain onOpenSettings={() => router.push('/settings')} onSelectRepository={(repositoryId) => {
      router.push({ pathname: '/explore', params: { repositoryId } });
    }} />
  );
}

