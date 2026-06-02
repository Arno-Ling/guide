import Fastify from 'fastify';
import sensible from '@fastify/sensible';
import { env } from './config/env.js';
import pgPlugin from './plugins/pg.js';
import redisPlugin from './plugins/redis.js';
import queuePlugin from './plugins/queue.js';
import swaggerPlugin from './plugins/swagger.js';
import sentryPlugin from './plugins/sentry.js';
import metricsPlugin from './plugins/metrics.js';
import errorHandlerPlugin from './errors/error-handler.js';
import authMiddleware from './auth/middleware.js';
import { authRoutes } from './auth/routes.js';
import { tripRoutes } from './routes/trip-routes.js';
import { bookingRoutes } from './routes/booking-routes.js';
import { aiRoutes } from './routes/ai-routes.js';
import { grabRoutes } from './routes/grab-routes.js';
import { deletionRoutes } from './preference/deletion-worker.js';

/**
 * Cloud_Service 入口 — Fastify 服务器。
 * 注册核心插件（PostgreSQL、Redis、BullMQ）并暴露健康检查端点。
 * Validates: Requirements 15.E.16
 */
async function buildServer() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      transport:
        env.NODE_ENV !== 'production'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
  });

  // 通用错误处理增强
  await app.register(sensible);

  // 核心基础设施插件
  await app.register(pgPlugin);
  await app.register(redisPlugin);
  await app.register(queuePlugin);

  // 监控与错误处理
  await app.register(sentryPlugin);
  await app.register(metricsPlugin);
  await app.register(errorHandlerPlugin);

  // API 文档（仅 dev 环境）
  await app.register(swaggerPlugin);

  // 鉴权中间件（校验 Bearer Token，公开路由自动跳过）
  await app.register(authMiddleware);

  // 鉴权路由（login / refresh / logout）
  await app.register(authRoutes);

  // 业务路由
  await app.register(tripRoutes);
  await app.register(bookingRoutes);
  await app.register(aiRoutes);
  await app.register(grabRoutes);
  await app.register(deletionRoutes);

  // 健康检查端点
  app.get('/healthz', async (_request, reply) => {
    const services: Record<string, string> = {};

    // 验证 PostgreSQL 可达
    try {
      const pgResult = await app.pg.query('SELECT 1 AS ok');
      services.postgres = pgResult.rows[0]?.ok === 1 ? 'healthy' : 'unhealthy';
    } catch {
      services.postgres = 'unavailable';
    }

    // 验证 Redis 可达
    try {
      const redisResult = await app.redis.ping();
      services.redis = redisResult === 'PONG' ? 'healthy' : 'unhealthy';
    } catch {
      services.redis = 'unavailable';
    }

    const allHealthy = Object.values(services).every((s) => s === 'healthy');

    return reply.status(allHealthy ? 200 : 207).send({
      status: allHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services,
    });
  });

  return app;
}

async function start() {
  const app = await buildServer();

  try {
    await app.listen({ port: env.PORT, host: '0.0.0.0' });
    app.log.info(`🚀 Cloud_Service 已启动 — http://localhost:${env.PORT}`);
    app.log.info(`   健康检查: http://localhost:${env.PORT}/healthz`);
  } catch (err) {
    app.log.fatal(err, '服务启动失败');
    process.exit(1);
  }
}

start();

export { buildServer };
