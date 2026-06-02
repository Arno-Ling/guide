/**
 * Deep_Link_Handler — 移动端深度链接调起与回退。
 *
 * 支持协议：ctrip:// | imeituan:// | taobao:// | qunar:// | amapuri:// | baidumap://
 * Linking.canOpenURL → 调起或回退 H5
 * 失败 2 次后展示手动指引
 *
 * Validates: Requirements 2.2, 2.3, 2.7, 14.1, 14.2, 14.4
 */

import { Linking } from 'react-native';

// ---------- Types ----------

export interface DeepLinkAttempt {
  bookingId: string;
  deepLink: string;
  fallbackUrl: string;
  attemptCount: number;
}

export type DeepLinkResult =
  | { type: 'opened'; url: string }
  | { type: 'fallback_h5'; url: string }
  | { type: 'manual_guide'; bookingId: string; attemptCount: number };

// ---------- Constants ----------

/** 失败超过此次数后展示手动指引 */
const MAX_ATTEMPTS_BEFORE_MANUAL = 2;

// ---------- Public API ----------

/**
 * 尝试调起深度链接。
 *
 * 1. 检查 App 是否已安装（canOpenURL）
 * 2. 已安装 → 调起
 * 3. 未安装或调起失败 → 回退 H5
 * 4. 连续失败超过 2 次 → 展示手动指引
 */
export async function openDeepLink(attempt: DeepLinkAttempt): Promise<DeepLinkResult> {
  // 超过最大尝试次数 → 手动指引
  if (attempt.attemptCount >= MAX_ATTEMPTS_BEFORE_MANUAL) {
    return {
      type: 'manual_guide',
      bookingId: attempt.bookingId,
      attemptCount: attempt.attemptCount,
    };
  }

  try {
    // 检查目标 App 是否可用
    const canOpen = await Linking.canOpenURL(attempt.deepLink);

    if (canOpen) {
      await Linking.openURL(attempt.deepLink);
      return { type: 'opened', url: attempt.deepLink };
    }

    // App 未安装，回退 H5
    return await openFallbackH5(attempt.fallbackUrl);
  } catch {
    // 调起失败，回退 H5
    return await openFallbackH5(attempt.fallbackUrl);
  }
}

/**
 * 打开 H5 回退链接。
 */
async function openFallbackH5(fallbackUrl: string): Promise<DeepLinkResult> {
  try {
    const canOpen = await Linking.canOpenURL(fallbackUrl);
    if (canOpen) {
      await Linking.openURL(fallbackUrl);
      return { type: 'fallback_h5', url: fallbackUrl };
    }
  } catch {
    // H5 也打不开
  }

  // 最终回退：用系统浏览器打开
  try {
    await Linking.openURL(fallbackUrl);
    return { type: 'fallback_h5', url: fallbackUrl };
  } catch {
    // 完全失败
    return { type: 'fallback_h5', url: fallbackUrl };
  }
}

/**
 * 检查指定协议是否可用（App 是否已安装）。
 */
export async function isAppInstalled(scheme: string): Promise<boolean> {
  try {
    return await Linking.canOpenURL(scheme);
  } catch {
    return false;
  }
}

/**
 * 批量检查已安装的 OTA App。
 */
export async function detectInstalledApps(): Promise<Record<string, boolean>> {
  const schemes = [
    { name: 'ctrip', scheme: 'ctrip://' },
    { name: 'meituan', scheme: 'imeituan://' },
    { name: 'fliggy', scheme: 'taobao://' },
    { name: 'qunar', scheme: 'qunar://' },
    { name: 'amap', scheme: 'amapuri://' },
    { name: 'baidumap', scheme: 'baidumap://' },
  ];

  const results: Record<string, boolean> = {};

  await Promise.all(
    schemes.map(async ({ name, scheme }) => {
      results[name] = await isAppInstalled(scheme);
    }),
  );

  return results;
}
