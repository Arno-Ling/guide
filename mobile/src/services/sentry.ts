/**
 * Sentry 错误监控（移动端）。
 *
 * - 捕获 JS 异常和原生崩溃
 * - 附加用户上下文
 * - 生产环境启用，开发环境可选
 *
 * 依赖：@sentry/react-native（需安装后启用真实 DSN）
 *
 * Validates: Requirements 15.D.14
 */

// ---------- Types ----------

export interface SentryService {
  init(): void;
  captureException(error: unknown, context?: Record<string, unknown>): void;
  captureMessage(message: string, level?: 'info' | 'warning' | 'error'): void;
  setUser(user: { id: string; username?: string } | null): void;
  setTag(key: string, value: string): void;
}

// ---------- Configuration ----------

/** Sentry DSN — 生产环境替换为真实值 */
const SENTRY_DSN = '';

// ---------- Implementation ----------

let initialized = false;

/**
 * 初始化 Sentry。在 App 启动时调用一次。
 */
export function initSentry(): void {
  if (initialized) return;

  if (!SENTRY_DSN) {
    if (__DEV__) {
      console.log('[Sentry] DSN 未配置，监控已禁用');
    }
    initialized = true;
    return;
  }

  try {
    // 动态导入避免未安装时崩溃
    const Sentry = require('@sentry/react-native');

    Sentry.init({
      dsn: SENTRY_DSN,
      environment: __DEV__ ? 'development' : 'production',
      tracesSampleRate: __DEV__ ? 1.0 : 0.2,
      enableAutoSessionTracking: true,
      attachStacktrace: true,
    });

    initialized = true;
    console.log('[Sentry] ✅ 已初始化');
  } catch (error) {
    console.warn('[Sentry] @sentry/react-native 未安装，监控已禁用', error);
    initialized = true;
  }
}

/**
 * 上报异常到 Sentry。
 */
export function captureException(error: unknown, context?: Record<string, unknown>): void {
  if (!SENTRY_DSN) {
    if (__DEV__) console.error('[Sentry] captureException:', error);
    return;
  }

  try {
    const Sentry = require('@sentry/react-native');
    Sentry.captureException(error, { extra: context });
  } catch {
    // Sentry 未安装，静默降级
  }
}

/**
 * 上报消息到 Sentry。
 */
export function captureMessage(
  message: string,
  level: 'info' | 'warning' | 'error' = 'info',
): void {
  if (!SENTRY_DSN) {
    if (__DEV__) console.log(`[Sentry] ${level}: ${message}`);
    return;
  }

  try {
    const Sentry = require('@sentry/react-native');
    Sentry.captureMessage(message, level);
  } catch {
    // 静默降级
  }
}

/**
 * 设置当前用户上下文。
 */
export function setUser(user: { id: string; username?: string } | null): void {
  if (!SENTRY_DSN) return;

  try {
    const Sentry = require('@sentry/react-native');
    Sentry.setUser(user);
  } catch {
    // 静默降级
  }
}

/**
 * 设置自定义标签。
 */
export function setTag(key: string, value: string): void {
  if (!SENTRY_DSN) return;

  try {
    const Sentry = require('@sentry/react-native');
    Sentry.setTag(key, value);
  } catch {
    // 静默降级
  }
}
