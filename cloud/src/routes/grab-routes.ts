/**
 * 抢票任务路由。
 *
 * POST /api/grab/create   — 创建抢票任务
 * GET  /api/grab/status   — 查询任务状态
 * POST /api/grab/cancel   — 取消任务
 * POST /api/grab/check    — 手动触发一次余票检查
 */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  checkTicketAvailability,
  executeGrabTask,
  generateCtripGrabSteps,
  type GrabTicketTask,
  type SeatType,
} from '../booking/ticket-grabber.js';

const createSchema = z.object({
  fromStation: z.string(),
  toStation: z.string(),
  date: z.string(),
  trainNo: z.string().optional(),
  seatPreference: z.array(z.enum(['business', 'first', 'second', 'soft_sleeper', 'hard_sleeper', 'hard_seat', 'no_seat'])),
  passengers: z.array(z.object({
    name: z.string(),
    idType: z.enum(['id_card', 'passport']),
    idNumber: z.string(),
    phone: z.string(),
  })),
});

// 内存存储（生产环境应该用数据库）
const tasks = new Map<string, GrabTicketTask>();

export async function grabRoutes(app: FastifyInstance): Promise<void> {
  // 创建抢票任务
  app.post('/api/grab/create', async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION', details: parsed.error.flatten() });
    }

    const userId = request.user?.sub ?? 'dev-user-001';
    const data = parsed.data;

    const task: GrabTicketTask = {
      id: crypto.randomUUID(),
      userId,
      fromStation: data.fromStation,
      toStation: data.toStation,
      date: data.date,
      trainNo: data.trainNo,
      seatPreference: data.seatPreference as SeatType[],
      passengers: data.passengers,
      status: 'monitoring',
      createdAt: new Date().toISOString(),
      checkCount: 0,
    };

    tasks.set(task.id, task);

    app.log.info({ taskId: task.id, from: task.fromStation, to: task.toStation }, '抢票任务已创建');

    return reply.status(201).send({
      taskId: task.id,
      status: task.status,
      message: `抢票任务已创建：${task.fromStation} → ${task.toStation}，${task.date}`,
    });
  });

  // 查询任务状态
  app.get('/api/grab/status', async (request, reply) => {
    const userId = request.user?.sub ?? 'dev-user-001';
    const userTasks = Array.from(tasks.values()).filter(t => t.userId === userId);
    return reply.send(userTasks);
  });

  // 手动触发余票检查
  app.post('/api/grab/check', async (request, reply) => {
    const { taskId } = request.body as { taskId: string };
    const task = tasks.get(taskId);

    if (!task) {
      return reply.status(404).send({ error: 'NOT_FOUND' });
    }

    task.checkCount++;
    task.lastCheckedAt = new Date().toISOString();

    // 执行抢票
    const result = await executeGrabTask(task);

    if (result.success) {
      task.status = 'found';

      // 生成操作步骤（发送给移动端 AccessibilityService）
      const grabSteps = generateCtripGrabSteps(
        task,
        result.trainNo!,
        result.seatType!,
      );

      return reply.send({
        ...result,
        grabCommand: grabSteps,
      });
    }

    return reply.send(result);
  });

  // 取消任务
  app.post('/api/grab/cancel', async (request, reply) => {
    const { taskId } = request.body as { taskId: string };
    const task = tasks.get(taskId);

    if (!task) {
      return reply.status(404).send({ error: 'NOT_FOUND' });
    }

    task.status = 'failed';
    tasks.delete(taskId);

    return reply.send({ message: '抢票任务已取消' });
  });

  // 查询余票（不创建任务，只查询）
  app.post('/api/grab/query', async (request, reply) => {
    const { fromStation, toStation, date, trainNo } = request.body as {
      fromStation: string; toStation: string; date: string; trainNo?: string;
    };

    const availability = await checkTicketAvailability(fromStation, toStation, date, trainNo);
    return reply.send(availability);
  });
}
