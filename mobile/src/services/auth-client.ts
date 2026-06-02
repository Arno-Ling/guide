/**
 * 鉴权客户端 — 登录、Token 续期、自动重试 401。
 *
 * - 登录后将 Token 对存入 Keychain/Keystore
 * - 请求返回 401 时自动使用 Refresh Token 续期
 * - 续期失败则清除本地 Token 并跳转登录页
 *
 * Validates: Requirements 15.B.5, 15.C.11
 */

import { API_BASE_URL } from '../config/dev';
import {
  storeTokens,
  getStoredTokens,
  clearTokens,
  secureGet,
  secureSet,
  KEY_ACCESS_TOKEN,
  KEY_REFRESH_TOKEN,
} from './secure-storage';

// ---------- Types ----------

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
  userId: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
}

// ---------- State ----------

/** 是否正在刷新 Token（防止并发刷新） */
let isRefreshing = false;

/** 等待刷新完成的请求队列 */
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

// ---------- Public API ----------

/**
 * 用户登录。
 */
export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error((error as { message?: string }).message || '登录失败');
  }

  const data = (await response.json()) as LoginResponse;

  // 安全存储 Token
  await storeTokens(data.accessToken, data.refreshToken, data.userId);

  return data;
}

/**
 * 用户登出。
 */
export async function logout(): Promise<void> {
  const { refreshToken } = await getStoredTokens();

  if (refreshToken) {
    // 通知服务端吊销 Refresh Token（best effort）
    try {
      const accessToken = await secureGet(KEY_ACCESS_TOKEN);
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // 登出请求失败不阻塞本地清理
    }
  }

  await clearTokens();
}

/**
 * 获取当前有效的 Access Token。
 * 如果已过期，自动使用 Refresh Token 续期。
 */
export async function getValidAccessToken(): Promise<string | null> {
  const accessToken = await secureGet(KEY_ACCESS_TOKEN);

  if (!accessToken) return null;

  // 简单检查 Token 是否快过期（解析 payload 中的 exp）
  if (!isTokenExpiringSoon(accessToken)) {
    return accessToken;
  }

  // Token 即将过期，尝试刷新
  return refreshAccessToken();
}

/**
 * 刷新 Access Token。
 * 使用队列机制防止并发刷新。
 */
export async function refreshAccessToken(): Promise<string | null> {
  // 如果已经在刷新中，排队等待
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      refreshQueue.push({ resolve, reject });
    });
  }

  isRefreshing = true;

  try {
    const refreshToken = await secureGet(KEY_REFRESH_TOKEN);

    if (!refreshToken) {
      throw new Error('无 Refresh Token');
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      // Refresh Token 也失效了，需要重新登录
      await clearTokens();
      throw new Error('Refresh Token 已失效');
    }

    const data = (await response.json()) as LoginResponse;

    // 存储新 Token 对
    await secureSet(KEY_ACCESS_TOKEN, data.accessToken);
    await secureSet(KEY_REFRESH_TOKEN, data.refreshToken);

    // 通知队列中的等待者
    refreshQueue.forEach(({ resolve }) => resolve(data.accessToken));
    refreshQueue = [];

    return data.accessToken;
  } catch (error) {
    // 通知队列中的等待者失败
    refreshQueue.forEach(({ reject }) =>
      reject(error instanceof Error ? error : new Error('Token 刷新失败')),
    );
    refreshQueue = [];

    return null;
  } finally {
    isRefreshing = false;
  }
}

/**
 * 获取当前鉴权状态。
 */
export async function getAuthState(): Promise<AuthState> {
  const { accessToken, userId } = await getStoredTokens();

  return {
    isAuthenticated: !!accessToken,
    userId,
  };
}

// ---------- Helpers ----------

/**
 * 检查 Token 是否在 5 分钟内过期。
 */
function isTokenExpiringSoon(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;

    const payload = JSON.parse(atob(parts[1]));
    const exp = payload.exp as number;
    const now = Math.floor(Date.now() / 1000);

    // 提前 5 分钟刷新
    return exp - now < 300;
  } catch {
    return true;
  }
}
