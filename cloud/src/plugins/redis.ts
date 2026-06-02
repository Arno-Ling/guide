import Redis from 'ioredis';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '../config/env.js';

/**
 * Redis 连接插件（基于 ioredis）。
 * 注册后可通过 fastify.redis 访问 Redis 实例。
 * Validates: Requirements 15.E.16
 */
async function redisPlugin(fastify: FastifyInstance): Promise<void> {
  const redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
    enableOfflineQueue: false,
  });

  try {
    await redis.connect();
    fastify.log.info('✅ Redis 连接已就绪');
  } catch (err) {
    fastify.log.warn('⚠️ Redis 连接失败，将以降级模式运行（鉴权 Token 吊销不可用）');
    // 降级：不抛出错误，允许服务继续启动
  }

  fastify.decorate('redis', redis);

  fastify.addHook('onClose', async () => {
    await redis.quit();
    fastify.log.info('Redis 连接已关闭');
  });
}

export default fp(redisPlugin, { name: 'redis' });

// 类型扩展
declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis;
  }
}
