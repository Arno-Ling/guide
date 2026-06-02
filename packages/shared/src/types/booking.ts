// Source: design.md §3.3 预订与深度链接

import type { Money } from './trip';

// Validates: Requirements 2, 14
export interface Booking {
  id: string;
  tripId: string;
  waypointId?: string;
  type: 'flight' | 'train' | 'hotel' | 'ticket' | 'car_rental';
  provider: OtaProvider;
  productId: string;
  params: BookingParams;
  status: 'pending' | 'redirected' | 'confirmed' | 'failed' | 'cancelled';
  price: Money;
  couponApplied?: string; // R2.6 合作优惠券
  deepLink: string;
  fallbackUrl: string; // R2.3 H5 回退
  attemptCount: number; // R2.7 失败计数
  externalOrderId?: string; // R14.3 回跳解析
  confirmationCode?: string;
  createdAt: string;
}

export type OtaProvider = 'ctrip' | 'meituan' | 'fliggy' | 'qunar';

export interface BookingParams {
  date?: string;
  checkIn?: string;
  checkOut?: string;
  passengers?: number;
  seatClass?: string;
  [key: string]: unknown;
}
