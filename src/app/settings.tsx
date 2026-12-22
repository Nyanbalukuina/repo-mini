import { router } from 'expo-router';
import SettingsMain from '@/screens/settings/main';

// 設定画面を開き、戻る操作では元の画面へ遷移する。
export default function Settings() {
  return (
    <SettingsMain onBack={() => {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }} />
  );
}

