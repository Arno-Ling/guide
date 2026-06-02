import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import { verifyToken, type TokenPayload } from './jwt.js';

/**
 * Fastify 鉴权中间件 — onRequest 钩子。
 *
 * - 从 Authorization: Bearer <token> 提取 Access Token
 * - 校验签名与过期时间
 * - 校验通过后将 payload 挂载到 request.user
 * - 校验失败返回 401
 *
 * 公开路由（如 /healthz、/api/auth/*）通过 skipAuth 装饰器跳过。
 *
 * Validates: Requirements 15.B.5
 */

// ---------- Type Augmentation ----------

declare module 'fastify' {
  interface FastifyRequest {
    user?: TokenPayload;
  }
  interface FastifyInstance {
    /** 标记路由为公开（不需要鉴权） */
    skipAuth: boolean;
  }
}

// ---------- Public Routes ----------

/** 不需要鉴权的路由前缀 */
const PUBLIC_PREFIXES = ['/healthz', '/api/auth/', '/docs', '/metrics'];

function isPublicRoute(url: string): boolean {
  return PUBLIC_PREFIXES.some((prefix) => url.startsWith(prefix));
}

// ---------- Plugin ----------

async function authMiddleware(app: FastifyInstance): Promise<void> {
  // 装饰器：允许路由级别跳过鉴权
  app.decorate('skipAuth', false);

  app.addHook('onRequest', async (request: FastifyRequest, reply: FastifyReply) => {
    // 公开路由跳过
    if (isPublicRoute(request.url)) {
      return;
    }

    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: '缺少有效的 Authorization 头',
      });
    }

    const token = authHeader.slice(7); // 去掉 "Bearer "
    const payload = verifyToken(token);

    if (!payload) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Token 无效或已过期',
      });
    }

    if (payload.type !== 'access') {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: '请使用 Access Token 访问此接口',
      });
    }

    // 挂载用户信息到 request
    request.user = payload;
  });
}

export default fp(authMiddleware, {
  name: 'auth-middleware',
  dependencies: ['redis'],
});
