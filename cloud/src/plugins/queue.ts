import { Queue, type QueueOptions } from 'bullmq';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '../config/env.js';

/**
 * BullMQ 队列工厂插件。
 * 提供 fastify.createQueue(name) 方法按需创建命名队列。
 * 所有队列共享同一 Redis 连接配置。
 * Validates: Requirements 15.E.16
 */

export interface QueueFactory {
  createQueue<T = unknown>(name: string, opts?: Partial<QueueOptions>): Queue<T>;
  closeAll(): Promise<void>;
}

async function queuePlugin(fastify: FastifyInstance): Promise<void> {
  const queues: Queue[] = [];

  const redisConnection = {
    host: new URL(env.REDIS_URL).hostname || 'localhost',
    port: Number(new URL(env.REDIS_URL).port) || 6379,
  };

  const factory: QueueFactory = {
    createQueue<T = unknown>(name: string, opts?: Partial<QueueOptions>): Queue<T> {
      const queue = new Queue<T>(name, {
        connection: redisConnection,
        ...opts,
      });
      queues.push(queue as unknown as Queue);
      fastify.log.info(`📦 BullMQ 队列 "${name}" 已创建`);
      return queue;
    },

    async closeAll(): Promise<void> {
      await Promise.all(queues.map((q) => q.close()));
    },
  };

  fastify.decorate('queues', factory);

  fastify.addHook('onClose', async () => {
    await factory.closeAll();
    fastify.log.info('BullMQ 所有队列已关闭');
  });
}

export default fp(queuePlugin, { name: 'queue' });

// 类型扩展
declare module 'fastify' {
  interface FastifyInstance {
    queues: QueueFactory;
  }
}
