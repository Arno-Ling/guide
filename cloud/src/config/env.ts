import { z } from 'zod';
import 'dotenv/config';

/**
 * 环境变量 Schema — 使用 Zod 校验，启动时若缺失必填项则立即报错退出。
 * Validates: Requirements 15.E.16
 */
const envSchema = z.object({
  /** PostgreSQL 连接字符串 */
  DATABASE_URL: z.string().url({ message: 'DATABASE_URL must be a valid connection string' }),

  /** Redis 连接字符串 */
  REDIS_URL: z.string().default('redis://localhost:6379'),

  /** 运行环境 */
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  /** 服务监听端口 */
  PORT: z.coerce.number().int().positive().default(3000),

  /** JWT 签名密钥 */
  JWT_SECRET: z.string().min(8, 'JWT_SECRET must be at least 8 characters'),

  /** DeepSeek API Key */
  DEEPSEEK_API_KEY: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ 环境变量校验失败:');
    console.error(result.error.format());
    process.exit(1);
  }
  return result.data;
}

export const env: Env = loadEnv();
