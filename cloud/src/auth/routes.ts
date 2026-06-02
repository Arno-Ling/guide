import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { issueTokenPair, verifyToken, refreshTokenKey } from './jwt.js';

/**
 * 鉴权路由模块。
 *
 * - POST /api/auth/login    — 用户登录，返回 Access + Refresh Token
 * - POST /api/auth/refresh  — 使用 Refresh Token 换取新 Token 对
 * - POST /api/auth/logout   — 吊销 Refresh Token
 *
 * Refresh Token 存储在 Redis 中，支持主动吊销。
 * 数据库用户表尚未建立（Task 3.1），当前使用占位验证逻辑。
 *
 * Validates: Requirements 15.B.5
 */

// ---------- Request Schemas ----------

const loginSchema = z.object({
  /** 用户名或邮箱 */
  username: z.string().min(1),
  /** 密码 */
  password: z.string().min(6),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

// ---------- Constants ----------

/** Refresh Token 在 Redis 中的 TTL：30 天（秒） */
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30;

// ---------- Route Registration ----------

export async function authRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /api/auth/login
   *
   * 验证用户凭证，签发 Token 对，将 Refresh Token 存入 Redis。
   */
  app.post('/api/auth/login', async (request: FastifyRequest, reply: FastifyReply) => {
    const parseResult = loginSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '请求参数无效',
        details: parseResult.error.flatten().fieldErrors,
      });
    }

    const { username, password } = parseResult.data;

    // TODO: Task 3.1 建表后替换为真实数据库查询
    // 当前占位逻辑：验证用户存在性 + 密码哈希比对
    const user = await authenticateUser(app, username, password);

    if (!user) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: '用户名或密码错误',
      });
    }

    // 签发 Token 对
    const tokenPair = issueTokenPair(user.id);

    // 将 Refresh Token 存入 Redis（支持吊销）
    const redisKey = refreshTokenKey(user.id, tokenPair.refreshToken);
    try {
      await app.redis.set(redisKey, '1', 'EX', REFRESH_TTL_SECONDS);
    } catch {
      app.log.warn('Redis 不可用，Refresh Token 吊销功能暂时不可用');
    }

    app.log.info({ userId: user.id }, '用户登录成功');

    return reply.status(200).send({
      ...tokenPair,
      userId: user.id,
    });
  });

  /**
   * POST /api/auth/refresh
   *
   * 使用有效的 Refresh Token 换取新的 Token 对。
   * 旧 Refresh Token 被吊销（Rotation）。
   */
  app.post('/api/auth/refresh', async (request: FastifyRequest, reply: FastifyReply) => {
    const parseResult = refreshSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '请提供 refreshToken',
      });
    }

    const { refreshToken } = parseResult.data;

    // 验证 Refresh Token 签名与过期
    const payload = verifyToken(refreshToken);
    if (!payload || payload.type !== 'refresh') {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Refresh Token 无效或已过期',
      });
    }

    // 检查 Redis 中是否存在（未被吊销）
    const redisKey = refreshTokenKey(payload.sub, refreshToken);
    let exists = '1'; // 默认允许（Redis 不可用时降级）
    try {
      exists = await app.redis.get(redisKey) ?? '';
    } catch {
      app.log.warn('Redis 不可用，跳过 Refresh Token 吊销检查');
    }

    if (!exists) {
      app.log.warn({ userId: payload.sub }, 'Refresh Token 已被吊销或不存在');
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Refresh Token 已失效，请重新登录',
      });
    }

    // 吊销旧 Refresh Token（Rotation）
    await app.redis.del(redisKey).catch(() => {});

    // 签发新 Token 对
    const newTokenPair = issueTokenPair(payload.sub);

    // 存储新 Refresh Token
    const newRedisKey = refreshTokenKey(payload.sub, newTokenPair.refreshToken);
    await app.redis.set(newRedisKey, '1', 'EX', REFRESH_TTL_SECONDS).catch(() => {});

    app.log.info({ userId: payload.sub }, 'Token 已刷新');

    return reply.status(200).send({
      ...newTokenPair,
      userId: payload.sub,
    });
  });

  /**
   * POST /api/auth/logout
   *
   * 吊销当前用户的 Refresh Token。
   * 需要 Access Token 鉴权（由 middleware 处理）。
   */
  app.post('/api/auth/logout', async (request: FastifyRequest, reply: FastifyReply) => {
    const parseResult = refreshSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: '请提供 refreshToken',
      });
    }

    const { refreshToken } = parseResult.data;
    const payload = verifyToken(refreshToken);

    if (payload) {
      const redisKey = refreshTokenKey(payload.sub, refreshToken);
      await app.redis.del(redisKey);
      app.log.info({ userId: payload.sub }, '用户已登出，Refresh Token 已吊销');
    }

    return reply.status(200).send({ message: '已成功登出' });
  });
}

// ---------- Placeholder Auth Logic ----------

interface AuthenticatedUser {
  id: string;
  username: string;
}

/**
 * 占位用户验证函数。
 * Task 3.1 建表后将替换为真实的数据库查询 + bcrypt 密码比对。
 */
async function authenticateUser(
  app: FastifyInstance,
  username: string,
  password: string,
): Promise<AuthenticatedUser | null> {
  // 尝试从数据库查询（如果 users 表已存在）
  try {
    const result = await app.pg.query(
      'SELECT id, username, password_hash FROM users WHERE username = $1 OR email = $1 LIMIT 1',
      [username],
    );

    if (result.rows.length === 0) {
      return null;
    }

    const user = result.rows[0];

    // TODO: 使用 bcrypt.compare(password, user.password_hash)
    // 当前占位：直接比对（仅开发阶段）
    if (user.password_hash !== password) {
      return null;
    }

    return { id: user.id, username: user.username };
  } catch {
    // users 表不存在时的降级处理（Task 3.1 之前）
    app.log.warn('users 表尚未创建，使用开发占位验证');

    // 开发环境占位账号
    if (username === 'dev' && password === 'dev123456') {
      return { id: 'dev-user-001', username: 'dev' };
    }

    return null;
  }
}
