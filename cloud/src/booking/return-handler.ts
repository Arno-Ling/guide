import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

/**
 * 预订回跳处理路由。
 *
 * POST /api/bookings/:id/return — OTA 回跳后移动端调用此接口确认预订状态。
 *
 * Validates: Requirements 2.4, 14.3
 */

const returnSchema = z.object({
  externalOrderId: z.string().optional(),
  confirmationCode: z.string().optional(),
  provider: z.string(),
  status: z.enum(['confirmed', 'failed', 'cancelled']),
});

export async function bookingReturnRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/bookings/:id/return', async (request, reply) => {
    const { id } = request.params as { id: string };

    const parseResult = returnSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '回跳参数无效',
        details: parseResult.error.flatten().fieldErrors,
      });
    }

    const { externalOrderId, confirmationCode, provider, status } = parseResult.data;

    // TODO: 从 BookingRepo 查找并更新
    // const booking = await bookingRepo.findById(id);
    // if (!booking) return reply.status(404).send(...)

    app.log.info(
      { bookingId: id, provider, status, externalOrderId },
      '预订回跳确认',
    );

    // 根据状态更新预订记录
    switch (status) {
      case 'confirmed':
        // await bookingRepo.confirmBooking(id, externalOrderId, confirmationCode)
        break;
      case 'failed':
        // await bookingRepo.updateStatus(id, 'failed')
        break;
      case 'cancelled':
        // await bookingRepo.updateStatus(id, 'cancelled')
        break;
    }

    return reply.status(200).send({
      bookingId: id,
      status,
      externalOrderId: externalOrderId ?? null,
      confirmationCode: confirmationCode ?? null,
      updatedAt: new Date().toISOString(),
    });
  });
}
