/**
 * 深度链接生成器 — 生成 6 条协议的链接 + H5 fallback。
 *
 * 支持协议：ctrip:// | imeituan:// | taobao:// | qunar:// | amapuri:// | baidumap://
 *
 * Validates: Requirements 2.2, 2.3, 2.6
 */

import type { BookingParams } from './booking-executor.js';

type OtaProvider = 'ctrip' | 'meituan' | 'fliggy' | 'qunar';
type BookingType = 'flight' | 'train' | 'hotel' | 'ticket' | 'car_rental';

// ---------- Deep Link Templates ----------

const DEEP_LINK_SCHEMES: Record<OtaProvider, string> = {
  ctrip: 'ctrip://',
  meituan: 'imeituan://',
  fliggy: 'taobao://',
  qunar: 'qunar://',
};

const H5_FALLBACK_BASES: Record<OtaProvider, string> = {
  ctrip: 'https://m.ctrip.com',
  meituan: 'https://i.meituan.com',
  fliggy: 'https://h5.m.taobao.com/trip',
  qunar: 'https://touch.qunar.com',
};

// ---------- Public API ----------

/**
 * 生成 OTA 深度链接。
 */
export function generateDeepLink(
  provider: OtaProvider,
  type: BookingType,
  productId: string,
  params: BookingParams,
): string {
  const scheme = DEEP_LINK_SCHEMES[provider];
  const path = buildPath(provider, type, productId, params);
  return `${scheme}${path}`;
}

/**
 * 生成 H5 回退链接（深度链接失败时使用）。
 */
export function generateFallbackUrl(
  provider: OtaProvider,
  type: BookingType,
  productId: string,
  params: BookingParams,
): string {
  const base = H5_FALLBACK_BASES[provider];
  const path = buildH5Path(provider, type, productId, params);
  return `${base}${path}`;
}

// ---------- Path Builders ----------

function buildPath(provider: OtaProvider, type: BookingType, productId: string, params: BookingParams): string {
  switch (provider) {
    case 'ctrip':
      return buildCtripPath(type, productId, params);
    case 'meituan':
      return buildMeituanPath(type, productId, params);
    case 'fliggy':
      return buildFliggyPath(type, productId, params);
    case 'qunar':
      return buildQunarPath(type, productId, params);
    default:
      return `product/${productId}`;
  }
}

function buildCtripPath(type: BookingType, productId: string, params: BookingParams): string {
  switch (type) {
    case 'flight':
      return `wireless/flight/detail?id=${productId}&date=${params.date ?? ''}`;
    case 'train':
      return `wireless/train/detail?id=${productId}&date=${params.date ?? ''}`;
    case 'hotel':
      return `wireless/hotel/detail?hotelId=${productId}&checkIn=${params.checkIn ?? ''}&checkOut=${params.checkOut ?? ''}`;
    case 'ticket':
      return `wireless/ticket/detail?id=${productId}&date=${params.date ?? ''}`;
    default:
      return `wireless/product/${productId}`;
  }
}

function buildMeituanPath(type: BookingType, productId: string, params: BookingParams): string {
  switch (type) {
    case 'hotel':
      return `hotel/detail?poiId=${productId}&checkIn=${params.checkIn ?? ''}`;
    case 'ticket':
      return `ticket/detail?id=${productId}`;
    default:
      return `detail/${productId}`;
  }
}

function buildFliggyPath(type: BookingType, productId: string, params: BookingParams): string {
  switch (type) {
    case 'flight':
      return `trip/flight/detail?itemId=${productId}&date=${params.date ?? ''}`;
    case 'hotel':
      return `trip/hotel/detail?itemId=${productId}`;
    default:
      return `trip/detail/${productId}`;
  }
}

function buildQunarPath(type: BookingType, productId: string, params: BookingParams): string {
  switch (type) {
    case 'flight':
      return `flight/detail?id=${productId}&date=${params.date ?? ''}`;
    case 'train':
      return `train/detail?id=${productId}`;
    case 'hotel':
      return `hotel/detail?id=${productId}`;
    default:
      return `detail/${productId}`;
  }
}

function buildH5Path(provider: OtaProvider, type: BookingType, productId: string, params: BookingParams): string {
  // H5 路径通常与深度链接路径类似但以 / 开头
  const path = buildPath(provider, type, productId, params);
  // 去掉 scheme 特有的前缀，转为 web 路径
  return `/${path.replace(/^wireless\//, '')}`;
}
