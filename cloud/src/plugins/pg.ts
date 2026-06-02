import { Pool } from 'pg';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '../config/env.js';

/**
 * PostgreSQL 连接池插件。
 * 注册后可通过 fastify.pg 访问连接池实例。
 * Validates: Requirements 15.E.16
 */
async function pgPlugin(fastify: FastifyInstance): Promise<void> {
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  // 验证连接可用
  try {
    const client = await pool.connect();
    client.release();
    fastify.log.info('✅ PostgreSQL 连接池已就绪');
  } catch (err) {
    fastify.log.warn(err, '⚠️ PostgreSQL 连接失败，将以降级模式运行（数据库功能不可用）');
    // 降级：不抛出错误，允许服务继续启动
  }

  fastify.decorate('pg', pool);

  fastify.addHook('onClose', async () => {
    await pool.end();
    fastify.log.info('PostgreSQL 连接池已关闭');
  });
}

export default fp(pgPlugin, { name: 'pg' });

// 类型扩展
declare module 'fastify' {
  interface FastifyInstance {
    pg: Pool;
  }
}
