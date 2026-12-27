import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { en, type Messages } from '@/locales/en';
import { ja } from '@/locales/ja';

// アプリ全体で共有する言語、表示テーマ、文字サイズの設定。
export type Language = 'en' | 'ja';
export type ThemeMode = 'light' | 'dark';
export type UiFontSize = 'small' | 'standard' | 'large';
export const codeFontSizeRange = { min: 10, max: 20, default: 14 } as const;
const commitKey = 'repomini.settings.autoCommit';
const languageKey = 'repomini.settings.language';
const themeKey = 'repomini.settings.theme';
const uiFontSizeKey = 'repomini.settings.uiFontSize';
const codeFontSizeKey = 'repomini.settings.codeFontSize';
const dictionaries: Record<Language, Messages> = { en, ja };

interface SettingsContextValue {
  autoCommit: boolean;
  setAutoCommit: (value: boolean) => void;
  language: Language;
  mode: ThemeMode;
  uiFontSize: UiFontSize;
  codeFontSize: number;
  messages: Messages;
  setLanguage: (language: Language) => void;
  setMode: (mode: ThemeMode) => void;
  setUiFontSize: (size: UiFontSize) => void;
  setCodeFontSize: (size: number) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

// 起動時に保存済みの設定を読み込む。
export function SettingsProvider({ children }: PropsWithChildren) {
  const [autoCommit, updateAutoCommit] = useState(false);
  const [language, updateLanguage] = useState<Language>('en');
  const [mode, updateMode] = useState<ThemeMode>('light');
  const [uiFontSize, updateUiFontSize] = useState<UiFontSize>('standard');
  const [codeFontSize, updateCodeFontSize] = useState<number>(codeFontSizeRange.default);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        const values = new Map(await AsyncStorage.multiGet([commitKey, languageKey, themeKey, uiFontSizeKey, codeFontSizeKey]));
        if (!active) return;
        updateAutoCommit(values.get(commitKey) === 'true');
        const savedLanguage = values.get(languageKey);
        const savedMode = values.get(themeKey);
        const savedUiFontSize = values.get(uiFontSizeKey);
        const savedCodeFontSize = Number(values.get(codeFontSizeKey));
        if (savedLanguage === 'en' || savedLanguage === 'ja') updateLanguage(savedLanguage);
        if (savedMode === 'light' || savedMode === 'dark') updateMode(savedMode);
        if (savedUiFontSize === 'small' || savedUiFontSize === 'standard' || savedUiFontSize === 'large') updateUiFontSize(savedUiFontSize);
        if (Number.isInteger(savedCodeFontSize) && savedCodeFontSize >= codeFontSizeRange.min && savedCodeFontSize <= codeFontSizeRange.max) updateCodeFontSize(savedCodeFontSize);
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
  function setAutoCommit(value: boolean) {
    updateAutoCommit(value);
    void AsyncStorage.setItem(commitKey, String(value)).catch(() => updateAutoCommit(false));
  }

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

  // UI文字サイズとコード文字サイズを個別に保存する。
  function setUiFontSize(value: UiFontSize) {
    updateUiFontSize(value);
    void AsyncStorage.setItem(uiFontSizeKey, value).catch(() => {
      console.warn('Could not save UI font size preference.');
    });
  }

  function setCodeFontSize(value: number) {
    if (!Number.isInteger(value) || value < codeFontSizeRange.min || value > codeFontSizeRange.max) return;
    updateCodeFontSize(value);
    void AsyncStorage.setItem(codeFontSizeKey, String(value)).catch(() => {
      console.warn('Could not save code font size preference.');
    });
  }

  if (!ready) return null;
  return (
    <SettingsContext.Provider value={{ autoCommit, setAutoCommit, language, mode, uiFontSize, codeFontSize, messages: dictionaries[language], setLanguage, setMode, setUiFontSize, setCodeFontSize }}>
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

