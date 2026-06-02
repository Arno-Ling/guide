/**
 * Universal Link / App Link 回跳解析。
 *
 * 解析 OTA 回跳 URL，提取预订确认信息。
 * 注册 iOS Associated Domains: applinks:link.travelcompanion.com
 * 注册 Android App Links intent-filter
 *
 * Validates: Requirements 2.4, 14.3
 */

// ---------- Types ----------

export interface BookingReturnData {
  /** 我方预订 ID */
  bookingId: string;
  /** OTA 外部订单号 */
  externalOrderId?: string;
  /** 确认码 */
  confirmationCode?: string;
  /** 回跳来源 */
  provider: string;
  /** 回跳状态 */
  status: 'confirmed' | 'failed' | 'cancelled' | 'unknown';
  /** 原始 URL */
  rawUrl: string;
}

// ---------- Public API ----------

/**
 * 解析回跳 URL。
 *
 * 预期格式：
 *   https://link.travelcompanion.com/booking/return?
 *     bookingId=xxx&orderId=yyy&code=zzz&provider=ctrip&status=confirmed
 */
export function parseBookingReturn(url: string): BookingReturnData | null {
  try {
    const parsed = new URL(url);

    // 验证是我们的域名
    if (!isOurDomain(parsed.hostname)) {
      return null;
    }

    // 验证路径
    if (!parsed.pathname.startsWith('/booking/return')) {
      return null;
    }

    const params = parsed.searchParams;
    const bookingId = params.get('bookingId');

    if (!bookingId) {
      return null;
    }

    return {
      bookingId,
      externalOrderId: params.get('orderId') ?? undefined,
      confirmationCode: params.get('code') ?? undefined,
      provider: params.get('provider') ?? 'unknown',
      status: parseStatus(params.get('status')),
      rawUrl: url,
    };
  } catch {
    return null;
  }
}

/**
 * 处理 App 启动时的初始 URL（冷启动回跳）。
 */
export function handleInitialUrl(url: string | null): BookingReturnData | null {
  if (!url) return null;
  return parseBookingReturn(url);
}

/**
 * 判断 URL 是否是预订回跳链接。
 */
export function isBookingReturnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return isOurDomain(parsed.hostname) && parsed.pathname.startsWith('/booking/return');
  } catch {
    return false;
  }
}

// ---------- Helpers ----------

function isOurDomain(hostname: string): boolean {
  return hostname === 'link.travelcompanion.com' || hostname === 'localhost';
}

function parseStatus(status: string | null): BookingReturnData['status'] {
  switch (status) {
    case 'confirmed':
    case 'success':
      return 'confirmed';
    case 'failed':
    case 'error':
      return 'failed';
    case 'cancelled':
    case 'cancel':
      return 'cancelled';
    default:
      return 'unknown';
  }
}
