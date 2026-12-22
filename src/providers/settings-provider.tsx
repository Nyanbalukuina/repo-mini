import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { en, type Messages } from '@/locales/en';
import { ja } from '@/locales/ja';

// アプリ全体で共有する言語と表示テーマの設定。
export type Language = 'en' | 'ja';
export type ThemeMode = 'light' | 'dark';
const languageKey = 'repomini.settings.language';
const themeKey = 'repomini.settings.theme';
const dictionaries: Record<Language, Messages> = { en, ja };

interface SettingsContextValue {
  language: Language;
  mode: ThemeMode;
  messages: Messages;
  setLanguage: (language: Language) => void;
  setMode: (mode: ThemeMode) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

// 起動時に言語・テーマを読み込み、初期設定は英語とライトモードにする。
export function SettingsProvider({ children }: PropsWithChildren) {
  const [language, updateLanguage] = useState<Language>('en');
  const [mode, updateMode] = useState<ThemeMode>('light');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        const values = new Map(await AsyncStorage.multiGet([languageKey, themeKey]));
        if (!active) return;
        const savedLanguage = values.get(languageKey);
        const savedMode = values.get(themeKey);
        if (savedLanguage === 'en' || savedLanguage === 'ja') updateLanguage(savedLanguage);
        if (savedMode === 'light' || savedMode === 'dark') updateMode(savedMode);
      } catch {
        // 読み込みに失敗した場合は初期設定で起動する。
      } finally {
        if (active) setReady(true);
      }
    }

    void restore();
    return () => { active = false; };
  }, []);

  // 選択した設定は画面へ即時反映し、再起動時にも利用できるようにする。
  function setLanguage(value: Language) {
    updateLanguage(value);
    void AsyncStorage.setItem(languageKey, value).catch(() => {
      console.warn('Could not save language preference.');
    });
  }

  function setMode(value: ThemeMode) {
    updateMode(value);
    void AsyncStorage.setItem(themeKey, value).catch(() => {
      console.warn('Could not save appearance preference.');
    });
  }

  if (!ready) return null;
  return (
    <SettingsContext.Provider value={{ language, mode, messages: dictionaries[language], setLanguage, setMode }}>
      {children}
    </SettingsContext.Provider>
  );
}

// 共通設定と現在の言語の翻訳文を取得する。
export function useSettings() {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error('SettingsProvider is required.');
  return settings;
}

