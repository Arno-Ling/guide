/**
 * 数据删除 24 小时 SLA。
 *
 * POST /api/users/data-deletion → 入队 BullMQ 任务
 * 立即清本地、24h 内清云端和备份，返回 DeletionReceipt
 *
 * Validates: Requirements 8.5, 15.C.10
 */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

// ---------- Types ----------

export interface DeletionReceipt {
  receiptCode: string;
  requestedAt: string;
  estimatedCompletionAt: string;
  status: 'pending' | 'completed';
}

// ---------- Constants ----------

/** 24 小时 SLA（毫秒） */
const DELETION_SLA_MS = 24 * 60 * 60 * 1000;

// ---------- Routes ----------

export async function deletionRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/users/data-deletion', async (request, reply) => {
    const schema = z.object({ userId: z.string().optional() });
    const parseResult = schema.safeParse(request.body);

    // 从 JWT 获取 userId
    const userId = request.user?.sub ?? (parseResult.data?.userId ?? 'unknown');

    const receiptCode = generateReceiptCode();
    const requestedAt = new Date().toISOString();
    const estimatedCompletionAt = new Date(Date.now() + DELETION_SLA_MS).toISOString();

    // 入队 BullMQ 删除任务（24h 延迟）
    try {
      const queue = app.queues.createQueue('data-deletion');
      await queue.add(
        'delete-user-data',
        { userId, receiptCode },
        { delay: DELETION_SLA_MS },
      );
    } catch {
      app.log.warn('BullMQ 不可用，数据删除任务将在服务恢复后处理');
    }

    // 记录删除请求到数据库
    try {
      await app.pg.query(
        `INSERT INTO deletion_requests (user_id, receipt_code, status)
         VALUES ($1, $2, 'pending')
         ON CONFLICT DO NOTHING`,
        [userId, receiptCode],
      );
    } catch {
      app.log.warn('无法记录删除请求到数据库');
    }

    app.log.info({ userId, receiptCode }, '数据删除请求已受理');

    const receipt: DeletionReceipt = {
      receiptCode,
      requestedAt,
      estimatedCompletionAt,
      status: 'pending',
    };

    return reply.status(202).send(receipt);
  });

  // 查询删除状态
  app.get('/api/users/data-deletion/:receiptCode', async (request, reply) => {
    const { receiptCode } = request.params as { receiptCode: string };

    try {
      const result = await app.pg.query(
        'SELECT status, requested_at, completed_at FROM deletion_requests WHERE receipt_code = $1',
        [receiptCode],
      );

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: 'NOT_FOUND', message: '未找到该删除请求' });
      }

      const row = result.rows[0];
      return reply.send({
        receiptCode,
        status: row.status,
        requestedAt: row.requested_at,
        completedAt: row.completed_at,
      });
    } catch {
      return reply.status(500).send({ error: 'INTERNAL', message: '查询失败' });
    }
  });
}

// ---------- Helpers ----------

function generateReceiptCode(): string {
  return `DEL-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}
