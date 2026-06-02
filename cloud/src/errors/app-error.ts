/**
 * 应用错误分类体系。
 *
 * 所有业务错误继承 AppError，按类型分类便于：
 * - 统一错误处理中间件返回合适的 HTTP 状态码
 * - Sentry 按类型分组
 * - 移动端展示中文可读错误
 *
 * Validates: Requirements 15.D.14
 */

export type ErrorCategory =
  | 'NETWORK'
  | 'VALIDATION'
  | 'PERMISSION'
  | 'DEEP_LINK'
  | 'BILLING'
  | 'PARTNER'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMIT'
  | 'INTERNAL';

export class AppError extends Error {
  public readonly category: ErrorCategory;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: Record<string, unknown>;

  constructor(params: {
    message: string;
    category: ErrorCategory;
    statusCode?: number;
    isOperational?: boolean;
    details?: Record<string, unknown>;
    cause?: Error;
  }) {
    super(params.message);
    this.name = 'AppError';
    this.category = params.category;
    this.statusCode = params.statusCode ?? categoryToStatus(params.category);
    this.isOperational = params.isOperational ?? true;
    this.details = params.details;
    if (params.cause) {
      this.cause = params.cause;
    }
  }
}

// ---------- 便捷工厂函数 ----------

export function validationError(message: string, details?: Record<string, unknown>): AppError {
  return new AppError({ message, category: 'VALIDATION', details });
}

export function notFoundError(message: string): AppError {
  return new AppError({ message, category: 'NOT_FOUND' });
}

export function permissionError(message: string): AppError {
  return new AppError({ message, category: 'PERMISSION' });
}

export function networkError(message: string, cause?: Error): AppError {
  return new AppError({ message, category: 'NETWORK', cause });
}

export function deepLinkError(message: string, details?: Record<string, unknown>): AppError {
  return new AppError({ message, category: 'DEEP_LINK', details });
}

export function billingError(message: string, details?: Record<string, unknown>): AppError {
  return new AppError({ message, category: 'BILLING', details });
}

export function partnerError(message: string, cause?: Error): AppError {
  return new AppError({ message, category: 'PARTNER', cause });
}

export function rateLimitError(message = '请求过于频繁，请稍后再试'): AppError {
  return new AppError({ message, category: 'RATE_LIMIT' });
}

export function internalError(message: string, cause?: Error): AppError {
  return new AppError({ message, category: 'INTERNAL', isOperational: false, cause });
}

// ---------- Helpers ----------

function categoryToStatus(category: ErrorCategory): number {
  switch (category) {
    case 'VALIDATION': return 400;
    case 'PERMISSION': return 403;
    case 'NOT_FOUND': return 404;
    case 'CONFLICT': return 409;
    case 'RATE_LIMIT': return 429;
    case 'NETWORK': return 502;
    case 'DEEP_LINK': return 502;
    case 'PARTNER': return 502;
    case 'BILLING': return 402;
    case 'INTERNAL': return 500;
    default: return 500;
  }
}
