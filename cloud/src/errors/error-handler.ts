import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from './app-error.js';

/**
 * 统一错误处理中间件 — Fastify setErrorHandler。
 *
 * - AppError：返回对应 statusCode + 中文消息 + 错误分类
 * - Fastify 内置错误（验证等）：返回 400
 * - 未知错误：返回 500 + 上报 Sentry
 *
 * Validates: Requirements 15.D.14
 */

async function errorHandlerPlugin(app: FastifyInstance): Promise<void> {
  app.setErrorHandler(
    async (error: FastifyError | AppError | Error, request: FastifyRequest, reply: FastifyReply) => {
      // 1. 业务错误（AppError）
      if (error instanceof AppError) {
        app.log.warn(
          { category: error.category, statusCode: error.statusCode, url: request.url },
          error.message,
        );

        return reply.status(error.statusCode).send({
          error: error.category,
          message: error.message,
          details: error.details,
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Fastify 内置验证错误
      if ('validation' in error && (error as FastifyError).validation) {
        return reply.status(400).send({
          error: 'VALIDATION',
          message: '请求参数校验失败',
          details: (error as FastifyError).validation,
          timestamp: new Date().toISOString(),
        });
      }

      // 3. Fastify 错误（带 statusCode）
      if ('statusCode' in error && typeof (error as FastifyError).statusCode === 'number') {
        const statusCode = (error as FastifyError).statusCode ?? 500;
        return reply.status(statusCode).send({
          error: statusCode >= 500 ? 'INTERNAL' : 'REQUEST_ERROR',
          message: error.message || '请求处理失败',
          timestamp: new Date().toISOString(),
        });
      }

      // 4. 未知错误 — 上报 Sentry，返回 500
      app.log.error(error, '未处理的服务器错误');

      // 上报 Sentry
      if (app.sentry) {
        app.sentry.captureException(error, {
          tags: { route: request.url, method: request.method },
        } as Record<string, unknown>);
      }

      return reply.status(500).send({
        error: 'INTERNAL',
        message: '服务器内部错误，请稍后重试',
        timestamp: new Date().toISOString(),
      });
    },
  );
}

export default fp(errorHandlerPlugin, {
  name: 'error-handler',
  dependencies: ['sentry'],
});
