import { createHmac, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';

/**
 * JWT 签发与校验模块。
 *
 * - Access Token：有效期 1 小时
 * - Refresh Token：有效期 30 天，存储在 Redis 中支持主动吊销
 *
 * 使用 HMAC-SHA256 签名（HS256），密钥来自 env.JWT_SECRET。
 * 不依赖第三方 JWT 库，保持轻量。
 *
 * Validates: Requirements 15.B.5
 */

// ---------- Types ----------

export interface TokenPayload {
  /** 用户 ID */
  sub: string;
  /** 签发时间（秒级 Unix 时间戳） */
  iat: number;
  /** 过期时间（秒级 Unix 时间戳） */
  exp: number;
  /** Token 类型 */
  type: 'access' | 'refresh';
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Access Token 过期时间（ISO 8601） */
  accessExpiresAt: string;
  /** Refresh Token 过期时间（ISO 8601） */
  refreshExpiresAt: string;
}

// ---------- Constants ----------

/** Access Token 有效期：1 小时 */
const ACCESS_TOKEN_TTL_SECONDS = 60 * 60;

/** Refresh Token 有效期：30 天 */
const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30;

// ---------- Helpers ----------

function base64UrlEncode(data: string | Buffer): string {
  const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
  return buf.toString('base64url');
}

function base64UrlDecode(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8');
}

function sign(headerAndPayload: string): string {
  const hmac = createHmac('sha256', env.JWT_SECRET);
  hmac.update(headerAndPayload);
  return hmac.digest('base64url');
}

// ---------- Public API ----------

/**
 * 签发一对 Access + Refresh Token。
 */
export function issueTokenPair(userId: string): TokenPair {
  const now = Math.floor(Date.now() / 1000);

  const accessPayload: TokenPayload = {
    sub: userId,
    iat: now,
    exp: now + ACCESS_TOKEN_TTL_SECONDS,
    type: 'access',
  };

  const refreshPayload: TokenPayload = {
    sub: userId,
    iat: now,
    exp: now + REFRESH_TOKEN_TTL_SECONDS,
    type: 'refresh',
  };

  const accessToken = encodeToken(accessPayload);
  const refreshToken = encodeToken(refreshPayload);

  return {
    accessToken,
    refreshToken,
    accessExpiresAt: new Date((now + ACCESS_TOKEN_TTL_SECONDS) * 1000).toISOString(),
    refreshExpiresAt: new Date((now + REFRESH_TOKEN_TTL_SECONDS) * 1000).toISOString(),
  };
}

/**
 * 校验并解码 Token。
 * 返回 payload 或 null（签名无效 / 已过期）。
 */
export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  const expectedSig = sign(`${headerB64}.${payloadB64}`);

  if (expectedSig !== signatureB64) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64)) as TokenPayload;
    const now = Math.floor(Date.now() / 1000);

    if (payload.exp < now) return null;

    return payload;
  } catch {
    return null;
  }
}

/**
 * 生成用于 Redis 存储的 Refresh Token 键。
 */
export function refreshTokenKey(userId: string, token: string): string {
  return `refresh:${userId}:${token.slice(-16)}`;
}

/**
 * 生成随机 Token ID（用于吊销追踪）。
 */
export function generateTokenId(): string {
  return randomBytes(16).toString('hex');
}

// ---------- Internal ----------

function encodeToken(payload: TokenPayload): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerB64 = base64UrlEncode(JSON.stringify(header));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(`${headerB64}.${payloadB64}`);
  return `${headerB64}.${payloadB64}.${signature}`;
}
