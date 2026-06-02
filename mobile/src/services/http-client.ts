/**
 * HTTP 客户端封装 — 统一网络请求入口。
 *
 * - 开发环境（__DEV__）：跳过 SSL Pinning，允许本地 HTTP 调试
 * - 生产环境：强制开启 SSL Pinning，证书集合从 assets/certs/ 读取
 *
 * Validates: Requirements 15.B.6, 15.B.7, 15.A.1
 */

import { API_BASE_URL } from '../config/dev';

// ---------- Types ----------

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** 超时毫秒数，默认 15000 */
  timeout?: number;
}

export interface HttpResponse<T = unknown> {
  status: number;
  data: T;
  headers: Record<string, string>;
}

// ---------- SSL Pinning 控制 ----------

/**
 * 是否跳过 SSL Pinning。
 * - __DEV__ 模式下默认跳过，避免本地 HTTPS 证书阻塞调试
 * - 生产构建强制开启 Pinning
 */
function shouldSkipPinning(): boolean {
  return __DEV__;
}

/**
 * 获取 SSL Pinning 配置。
 * 生产环境返回证书哈希列表；开发环境返回空（跳过）。
 */
function getSslPinningConfig(): { certs: string[] } | null {
  if (shouldSkipPinning()) {
    return null;
  }

  // 生产环境证书指纹列表（SHA-256）
  // 实际证书在 mobile/assets/certs/ 目录下管理
  return {
    certs: [
      // 后续由 Task 2.3 填充真实证书指纹
      'sha256/PLACEHOLDER_CERT_HASH_1',
      'sha256/PLACEHOLDER_CERT_HASH_2',
    ],
  };
}

// ---------- HTTP Client ----------

/**
 * 发起 HTTP 请求。
 *
 * 开发环境使用标准 fetch（无 SSL Pinning）；
 * 生产环境通过 react-native-ssl-pinning 发起请求。
 */
export async function httpRequest<T = unknown>(
  options: HttpRequestOptions,
): Promise<HttpResponse<T>> {
  const { method = 'GET', path, body, headers = {}, timeout = 15000 } = options;

  const url = `${API_BASE_URL}${path}`;

  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...headers,
  };

  const pinningConfig = getSslPinningConfig();

  if (pinningConfig === null) {
    // 开发环境：标准 fetch，无 SSL Pinning
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method,
        headers: defaultHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const data = (await response.json()) as T;

      return {
        status: response.status,
        data,
        headers: Object.fromEntries(response.headers.entries()),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // 生产环境：使用 react-native-ssl-pinning
  // 动态 import 避免开发环境加载原生模块报错
  const { fetch: sslFetch } = await import('react-native-ssl-pinning');

  const response = await sslFetch(url, {
    method,
    headers: defaultHeaders,
    body: body ? JSON.stringify(body) : undefined,
    timeoutInterval: timeout,
    sslPinning: {
      certs: pinningConfig.certs,
    },
  });

  return {
    status: response.status,
    data: response.json() as T,
    headers: (response.headers as Record<string, string>) ?? {},
  };
}

/**
 * 便捷 GET 请求
 */
export function get<T = unknown>(path: string, headers?: Record<string, string>) {
  return httpRequest<T>({ method: 'GET', path, headers });
}

/**
 * 便捷 POST 请求
 */
export function post<T = unknown>(path: string, body?: unknown, headers?: Record<string, string>) {
  return httpRequest<T>({ method: 'POST', path, body, headers });
}
