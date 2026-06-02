/**
 * 安全存储封装 — 基于 react-native-keychain。
 *
 * - iOS：使用 Keychain，accessibleWhenUnlockedThisDeviceOnly
 * - Android：使用 Keystore AES/GCM 加密
 *
 * 用于存储 JWT Token、加密密钥等敏感数据。
 *
 * Validates: Requirements 15.B.5, 15.C.11
 */

import * as Keychain from 'react-native-keychain';

// ---------- Types ----------

export interface SecureStorageItem {
  key: string;
  value: string;
}

// ---------- Constants ----------

/** Keychain 服务名前缀 */
const SERVICE_PREFIX = 'com.travelcompanion';

/** Access Token 存储键 */
export const KEY_ACCESS_TOKEN = 'access_token';

/** Refresh Token 存储键 */
export const KEY_REFRESH_TOKEN = 'refresh_token';

/** 用户 ID 存储键 */
export const KEY_USER_ID = 'user_id';

/** 偏好加密密钥存储键 */
export const KEY_PREFERENCE_ENCRYPTION = 'preference_encryption_key';

// ---------- Public API ----------

/**
 * 安全存储一个键值对。
 * iOS: ACCESSIBLE_WHEN_UNLOCKED_THIS_DEVICE_ONLY
 * Android: Keystore AES/GCM
 */
export async function secureSet(key: string, value: string): Promise<boolean> {
  try {
    await Keychain.setGenericPassword(key, value, {
      service: `${SERVICE_PREFIX}.${key}`,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      // Android: 使用硬件级 Keystore
      securityLevel: Keychain.SECURITY_LEVEL.SECURE_HARDWARE,
    });
    return true;
  } catch (error) {
    console.error(`[SecureStorage] 写入失败: ${key}`, error);
    return false;
  }
}

/**
 * 从安全存储读取值。
 * 返回 null 表示不存在或读取失败。
 */
export async function secureGet(key: string): Promise<string | null> {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: `${SERVICE_PREFIX}.${key}`,
    });

    if (!credentials) return null;

    return credentials.password;
  } catch (error) {
    console.error(`[SecureStorage] 读取失败: ${key}`, error);
    return null;
  }
}

/**
 * 从安全存储删除一个键。
 */
export async function secureDelete(key: string): Promise<boolean> {
  try {
    await Keychain.resetGenericPassword({
      service: `${SERVICE_PREFIX}.${key}`,
    });
    return true;
  } catch (error) {
    console.error(`[SecureStorage] 删除失败: ${key}`, error);
    return false;
  }
}

/**
 * 存储 Token 对到安全存储。
 */
export async function storeTokens(
  accessToken: string,
  refreshToken: string,
  userId: string,
): Promise<boolean> {
  const results = await Promise.all([
    secureSet(KEY_ACCESS_TOKEN, accessToken),
    secureSet(KEY_REFRESH_TOKEN, refreshToken),
    secureSet(KEY_USER_ID, userId),
  ]);

  return results.every(Boolean);
}

/**
 * 读取存储的 Token 对。
 */
export async function getStoredTokens(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
}> {
  const [accessToken, refreshToken, userId] = await Promise.all([
    secureGet(KEY_ACCESS_TOKEN),
    secureGet(KEY_REFRESH_TOKEN),
    secureGet(KEY_USER_ID),
  ]);

  return { accessToken, refreshToken, userId };
}

/**
 * 清除所有存储的 Token（登出时调用）。
 */
export async function clearTokens(): Promise<void> {
  await Promise.all([
    secureDelete(KEY_ACCESS_TOKEN),
    secureDelete(KEY_REFRESH_TOKEN),
    secureDelete(KEY_USER_ID),
  ]);
}
