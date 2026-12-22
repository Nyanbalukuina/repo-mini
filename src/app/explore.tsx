import { router, useLocalSearchParams } from 'expo-router';
import ExplorerMain from '@/screens/explorer/main';

// ルートパラメーターと画面遷移をエクスプローラーへ渡す。
export default function Explore() {
  const { repositoryId, path = '' } = useLocalSearchParams<{ repositoryId?: string; path?: string }>();

  return (
    <ExplorerMain
      repositoryId={repositoryId}
      path={path}
      onChangePath={(nextPath) => router.setParams({ path: nextPath })}
      onExit={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      }}
      onReturnToList={() => router.replace('/')}
      onOpenSettings={() => router.push('/settings')}
    />
  );
}

