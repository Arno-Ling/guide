/**
 * Trip REST 路由。
 *
 * GET  /api/trips          — 获取用户行程列表
 * POST /api/trips          — 创建新行程（触发 planTrip）
 * GET  /api/trips/:id      — 获取行程详情
 * POST /api/trips/:id/confirm — 确认行程
 */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { planTrip } from '../engine/plan-trip.js';
import { TripRepo } from '../repos/trip-repo.js';

const createTripSchema = z.object({
  originName: z.string(),
  originLat: z.number(),
  originLng: z.number(),
  destinationName: z.string(),
  destinationLat: z.number(),
  destinationLng: z.number(),
  startDate: z.string(),
  endDate: z.string(),
  budgetTotal: z.number().positive(),
  fitnessLevel: z.enum(['low', 'medium', 'high']).default('medium'),
  transportPreference: z.array(z.string()).default([]),
  tripScale: z.enum(['long', 'short']).default('short'),
});

export async function tripRoutes(app: FastifyInstance): Promise<void> {
  const repo = new TripRepo(app.pg);

  // GET /api/trips
  app.get('/api/trips', async (request, reply) => {
    const userId = request.user?.sub ?? 'dev-user-001';
    try {
      const trips = await repo.findByUserId(userId);
      return reply.send(trips.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        startDate: t.start_date,
        endDate: t.end_date,
        destinationName: t.destination_name,
        totalEstimatedCost: t.total_estimated_cost ?? 0,
        updatedAt: t.updated_at,
      })));
    } catch {
      return reply.status(500).send({ error: 'INTERNAL', message: '获取行程失败' });
    }
  });

  // POST /api/trips
  app.post('/api/trips', async (request, reply) => {
    const parsed = createTripSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION', details: parsed.error.flatten() });
    }

    const userId = request.user?.sub ?? 'dev-user-001';
    const data = parsed.data;

    try {
      // 调用 Decision_Engine 生成行程
      const plan = await planTrip(
        {
          origin: { id: 'o1', name: data.originName, coordinates: { lat: data.originLat, lng: data.originLng } },
          destination: { id: 'd1', name: data.destinationName, coordinates: { lat: data.destinationLat, lng: data.destinationLng } },
          startDate: data.startDate,
          endDate: data.endDate,
          budget: { totalCap: { amount: data.budgetTotal, currency: 'CNY' } },
          fitness: data.fitnessLevel,
          transportPreference: data.transportPreference as never[],
          tripScale: data.tripScale,
        },
        {
          userId,
          preferences: { walkingStamina: 'medium', hikingStamina: 'medium', travelPace: 'normal', preferredCuisines: [], preferredAttractionTypes: [] },
          history: { autoDefaultFields: [], manualOverrideFields: [], pastChoices: [] },
          subscriptionTier: 'free',
        },
      );

      // 持久化到数据库
      const saved = await repo.create({
        userId,
        title: plan.title,
        originName: data.originName,
        originLat: data.originLat,
        originLng: data.originLng,
        destinationName: data.destinationName,
        destinationLat: data.destinationLat,
        destinationLng: data.destinationLng,
        startDate: data.startDate,
        endDate: data.endDate,
        budgetTotalAmount: data.budgetTotal,
        fitnessLevel: data.fitnessLevel,
        transportPreference: data.transportPreference,
      });

      return reply.status(201).send({ ...plan, id: saved.id });
    } catch (err) {
      app.log.error(err, '创建行程失败');
      return reply.status(500).send({ error: 'INTERNAL', message: '行程规划失败，请重试' });
    }
  });

  // GET /api/trips/:id
  app.get('/api/trips/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const trip = await repo.findById(id);
      if (!trip) return reply.status(404).send({ error: 'NOT_FOUND', message: '行程不存在' });
      return reply.send({
        id: trip.id,
        title: trip.title,
        status: trip.status,
        recommendationReason: trip.recommendation_reason ?? '基于您的偏好智能推荐',
        totalEstimatedCost: trip.total_estimated_cost ?? 0,
        totalWaterRecommendationMl: trip.total_water_recommendation_ml ?? 0,
        waypoints: [],
      });
    } catch {
      return reply.status(500).send({ error: 'INTERNAL', message: '获取行程失败' });
    }
  });

  // POST /api/trips/:id/confirm
  app.post('/api/trips/:id/confirm', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const updated = await repo.updateStatus(id, 'confirmed');
      if (!updated) return reply.status(404).send({ error: 'NOT_FOUND' });
      return reply.send({ id, status: 'confirmed' });
    } catch {
      return reply.status(500).send({ error: 'INTERNAL', message: '确认行程失败' });
    }
  });
}
