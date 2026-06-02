/**
 * SSL Pinning 策略模块。
 *
 * - 证书不匹配时抛出 SslPinningError
 * - 记录到本地日志与 Sentry
 * - 生产环境强制开启，开发环境跳过
 *
 * Validates: Requirements 15.B.6, 15.B.7
 */

// ---------- Types ----------

export class SslPinningError extends Error {
  public readonly hostname: string;
  public readonly expectedPins: string[];
  public readonly receivedPin?: string;
  public readonly timestamp: string;

  constructor(params: {
    hostname: string;
    expectedPins: string[];
    receivedPin?: string;
    message?: string;
  }) {
    super(params.message || `SSL Pinning 验证失败: ${params.hostname}`);
    this.name = 'SslPinningError';
    this.hostname = params.hostname;
    this.expectedPins = params.expectedPins;
    this.receivedPin = params.receivedPin;
    this.timestamp = new Date().toISOString();
  }
}

export interface PinningConfig {
  /** 域名 */
  hostname: string;
  /** SHA-256 证书指纹列表（支持多个用于轮换） */
  pins: string[];
  /** 是否包含备用 CA 指纹 */
  includeSubdomains?: boolean;
}

// ---------- Pin Registry ----------

/**
 * 生产环境证书指纹注册表。
 * 每个域名可配置多个指纹（主证书 + 备用证书），支持证书轮换。
 */
const PRODUCTION_PINS: PinningConfig[] = [
  {
    hostname: 'api.travelcompanion.com',
    pins: [
      // 主证书指纹（Task 5 部署时替换为真实值）
      'sha256/PLACEHOLDER_PRIMARY_CERT_HASH',
      // 备用证书指纹
      'sha256/PLACEHOLDER_BACKUP_CERT_HASH',
    ],
    includeSubdomains: true,
  },
];

// ---------- Public API ----------

/**
 * 获取当前环境的 Pinning 配置。
 * 开发环境返回空数组（跳过 Pinning）。
 */
export function getPinningConfigs(): PinningConfig[] {
  if (__DEV__) {
    return [];
  }
  return PRODUCTION_PINS;
}

/**
 * 检查是否应该对指定域名启用 SSL Pinning。
 */
export function shouldPinHostname(hostname: string): boolean {
  if (__DEV__) return false;

  return PRODUCTION_PINS.some(
    (config) =>
      config.hostname === hostname ||
      (config.includeSubdomains && hostname.endsWith(`.${config.hostname}`)),
  );
}

/**
 * 获取指定域名的证书指纹列表。
 */
export function getPinsForHostname(hostname: string): string[] {
  const config = PRODUCTION_PINS.find(
    (c) =>
      c.hostname === hostname ||
      (c.includeSubdomains && hostname.endsWith(`.${c.hostname}`)),
  );

  return config?.pins ?? [];
}

/**
 * 处理 SSL Pinning 失败事件。
 * - 创建 SslPinningError
 * - 记录到本地日志
 * - 上报 Sentry（Task 4.1 接入后启用）
 */
export function handlePinningFailure(params: {
  hostname: string;
  receivedPin?: string;
}): SslPinningError {
  const expectedPins = getPinsForHostname(params.hostname);

  const error = new SslPinningError({
    hostname: params.hostname,
    expectedPins,
    receivedPin: params.receivedPin,
    message: `SSL 证书验证失败: ${params.hostname} 的证书指纹不在信任列表中`,
  });

  // 本地日志
  console.error('[SSL Pinning]', {
    hostname: error.hostname,
    expectedPins: error.expectedPins,
    receivedPin: error.receivedPin,
    timestamp: error.timestamp,
  });

  // TODO: Task 4.1 接入 Sentry 后启用
  // Sentry.captureException(error, {
  //   tags: { module: 'ssl-pinning' },
  //   extra: { hostname, receivedPin, expectedPins },
  // });

  return error;
}
