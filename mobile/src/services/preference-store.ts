/**
 * Preference_Store — 移动端本地加密存储。
 *
 * MMKV 加密模式，密钥存 Keychain/Keystore。
 * pickForRequest：仅返回请求所需字段（最小化传输）。
 *
 * Validates: Requirements 8.1, 8.2
 */

import { MMKV } from 'react-native-mmkv';
import { secureGet, secureSet } from './secure-storage';

// ---------- Constants ----------

const PREF_ENCRYPTION_KEY_ID = 'preference_mmkv_key';
const PREF_STORAGE_ID = 'user_preferences';

// ---------- Types ----------

export interface UserPreference {
  userId: string;
  walkingStamina: 'low' | 'medium' | 'high';
  hikingStamina: 'low' | 'medium' | 'high';
  dietaryRestrictions: string[];
  preferredCuisines: string[];
  preferredAttractionTypes: string[];
  travelPace: 'slow' | 'normal' | 'fast';
  musicGenres?: string[];
  photoStyle?: 'candid' | 'scenery' | 'portrait';
  crossDeviceSyncEnabled: boolean;
  localUpdatedAt: string;
}

// ---------- Storage Instance ----------

let storage: MMKV | null = null;

async function getStorage(): Promise<MMKV> {
  if (storage) return storage;

  // 从 Keychain 获取加密密钥
  let encryptionKey = await secureGet(PREF_ENCRYPTION_KEY_ID);

  if (!encryptionKey) {
    // 首次使用，生成随机密钥
    encryptionKey = generateRandomKey();
    await secureSet(PREF_ENCRYPTION_KEY_ID, encryptionKey);
  }

  storage = new MMKV({
    id: PREF_STORAGE_ID,
    encryptionKey,
  });

  return storage;
}

// ---------- Public API ----------

/**
 * 保存用户偏好。
 */
export async function savePreferences(prefs: UserPreference): Promise<void> {
  const store = await getStorage();
  store.set('preferences', JSON.stringify({
    ...prefs,
    localUpdatedAt: new Date().toISOString(),
  }));
}

/**
 * 读取用户偏好。
 */
export async function loadPreferences(): Promise<UserPreference | null> {
  const store = await getStorage();
  const raw = store.getString('preferences');
  if (!raw) return null;

  try {
    return JSON.parse(raw) as UserPreference;
  } catch {
    return null;
  }
}

/**
 * 仅返回请求所需字段（最小化传输，R8.2）。
 */
export async function pickForRequest(
  requiredFields: (keyof UserPreference)[],
): Promise<Partial<UserPreference>> {
  const prefs = await loadPreferences();
  if (!prefs) return {};

  const result: Partial<UserPreference> = {};
  for (const field of requiredFields) {
    if (field in prefs) {
      (result as Record<string, unknown>)[field] = prefs[field];
    }
  }
  return result;
}

/**
 * 清除本地偏好数据（登出或删除账号时调用）。
 */
export async function clearPreferences(): Promise<void> {
  const store = await getStorage();
  store.clearAll();
}

// ---------- Helpers ----------

function generateRandomKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let key = '';
  for (let i = 0; i < 32; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return key;
}
