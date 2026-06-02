/**
 * Booking REST 路由。
 *
 * GET  /api/trips/:tripId/bookings     — 获取行程预订列表
 * POST /api/bookings/:id/return        — OTA 回跳确认
 * POST /api/bookings/:id/manual-confirm — 手动确认已下单
 */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { BookingRepo } from '../repos/booking-repo.js';

export async function bookingRoutes(app: FastifyInstance): Promise<void> {
  const repo = new BookingRepo(app.pg);

  // GET /api/trips/:tripId/bookings
  app.get('/api/trips/:tripId/bookings', async (request, reply) => {
    const { tripId } = request.params as { tripId: string };
    try {
      const bookings = await repo.findByTripId(tripId);
      return reply.send(bookings.map((b) => ({
        id: b.id,
        tripId: b.trip_id,
        type: b.type,
        provider: b.provider,
        status: b.status,
        price: b.price ?? 0,
        deepLink: b.deep_link ?? '',
        fallbackUrl: b.fallback_url ?? '',
        attemptCount: b.attempt_count,
        createdAt: b.created_at,
      })));
    } catch {
      return reply.status(500).send({ error: 'INTERNAL', message: '获取预订失败' });
    }
  });

  // POST /api/bookings/:id/return
  app.post('/api/bookings/:id/return', async (request, reply) => {
    const { id } = request.params as { id: string };
    const schema = z.object({
      externalOrderId: z.string().optional(),
      confirmationCode: z.string().optional(),
      provider: z.string(),
      status: z.enum(['confirmed', 'failed', 'cancelled']),
    });

    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION' });
    }

    try {
      if (parsed.data.status === 'confirmed' && parsed.data.externalOrderId) {
        await repo.confirmBooking(id, parsed.data.externalOrderId, parsed.data.confirmationCode);
      } else {
        await repo.updateStatus(id, parsed.data.status);
      }
      return reply.send({ bookingId: id, status: parsed.data.status });
    } catch {
      return reply.status(500).send({ error: 'INTERNAL' });
    }
  });

  // POST /api/bookings/:id/manual-confirm
  app.post('/api/bookings/:id/manual-confirm', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      await repo.updateStatus(id, 'confirmed');
      return reply.send({ bookingId: id, status: 'confirmed' });
    } catch {
      return reply.status(500).send({ error: 'INTERNAL' });
    }
  });
}
