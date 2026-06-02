import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

/**
 * Sentry 错误监控插件（云端）。
 *
 * - 捕获未处理异常和 Fastify 错误
 * - 附加请求上下文（userId、路由、方法）
 * - 生产环境启用，开发环境可选
 *
 * 依赖：@sentry/node（需安装后启用真实 DSN）
 *
 * Validates: Requirements 15.D.14
 */

// Sentry DSN 从环境变量读取，未配置时降级为 noop
const SENTRY_DSN = process.env.SENTRY_DSN || '';

interface SentryLike {
  init(options: Record<string, unknown>): void;
  captureException(error: unknown, context?: Record<string, unknown>): void;
  captureMessage(message: string, level?: string): void;
  setUser(user: { id: string } | null): void;
  setTag(key: string, value: string): void;
}

/** Sentry 实例（延迟初始化） */
let sentry: SentryLike | null = null;

async function sentryPlugin(app: FastifyInstance): Promise<void> {
  if (!SENTRY_DSN) {
    app.log.info('⚠️ SENTRY_DSN 未配置，Sentry 监控已禁用');
    // 注册 noop 装饰器
    app.decorate('sentry', createNoopSentry());
    return;
  }

  try {
    // 动态导入避免未安装时报错
    const Sentry = await import('@sentry/node');

    Sentry.init({
      dsn: SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
      integrations: [],
    });

    sentry = Sentry as unknown as SentryLike;
    app.log.info('✅ Sentry 已初始化');
  } catch {
    app.log.warn('⚠️ @sentry/node 未安装，Sentry 监控已禁用');
    sentry = createNoopSentry();
  }

  app.decorate('sentry', sentry);

  // 全局错误钩子：上报到 Sentry
  app.addHook('onError', async (request, _reply, error) => {
    if (!sentry) return;

    sentry.captureException(error, {
      tags: {
        route: request.routeOptions?.url ?? request.url,
        method: request.method,
      },
      user: request.user ? { id: request.user.sub } : undefined,
    } as Record<string, unknown>);
  });
}

function createNoopSentry(): SentryLike {
  return {
    init() {},
    captureException() {},
    captureMessage() {},
    setUser() {},
    setTag() {},
  };
}

export default fp(sentryPlugin, { name: 'sentry' });

// 类型扩展
declare module 'fastify' {
  interface FastifyInstance {
    sentry: SentryLike;
  }
}
