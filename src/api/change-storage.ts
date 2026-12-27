import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { GithubApiError } from './github';
import type { PendingChange } from './types';

// アカウントごとの暗号鍵は端末の保護領域だけに保存する。
async function deviceKey(userId: number, create: boolean) {
  const keyName = 'repomini.drafts.' + userId;
  const saved = await SecureStore.getItemAsync(keyName);
  if (saved) return AESEncryptionKey.import(saved, 'base64');
  if (!create) throw new Error('Missing device key');
  const key = await AESEncryptionKey.generate();
  await SecureStore.setItemAsync(keyName, await key.encoded('base64'));
  return key;
}

// 読み込み失敗は空の一覧と区別し、既存データを上書きしない。
export async function readChanges(scope: string, userId: number): Promise<PendingChange[]> {
  try {
    const saved = await AsyncStorage.getItem(scope);
    if (saved === null) return [];
    const key = await deviceKey(userId, false);
    const data = await aesDecryptAsync(AESSealedData.fromCombined(saved), key, { additionalData: new TextEncoder().encode(scope) });
    const items = JSON.parse(new TextDecoder().decode(data));
    if (!Array.isArray(items)) throw new Error('Invalid drafts');
    return items;
  } catch {
    throw new GithubApiError('Cannot open drafts', 0, 'localStorage');
  }
}

// 同じリポジトリ・ブランチの変更をまとめて暗号化してから置き換える。
export async function writeChanges(scope: string, userId: number, changes: PendingChange[]) {
  try {
    if (!changes.length) return await AsyncStorage.removeItem(scope);
    const key = await deviceKey(userId, true);
    const encoder = new TextEncoder();
    const sealed = await aesEncryptAsync(encoder.encode(JSON.stringify(changes)), key, { additionalData: encoder.encode(scope) });
    const value = await sealed.combined('base64');
    // Android の行読み取り上限を超える前に保存を止め、既存の変更を保護する。
    if (value.length > 1900000) throw new Error('Draft limit');
    await AsyncStorage.setItem(scope, value);
  } catch {
    throw new GithubApiError('Cannot save drafts', 0, 'localStorage');
  }
}
