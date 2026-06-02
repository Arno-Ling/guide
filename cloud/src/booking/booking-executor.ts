/**
 * Booking_Executor — 预订执行器核心。
 *
 * - createBooking：创建预订记录 + 生成深度链接
 * - findAffected：查找行程中受影响的预订（重规划用）
 *
 * Validates: Requirements 2.1, 2.6
 */

import { generateDeepLink, generateFallbackUrl } from './deep-link-generator.js';

// ---------- Types ----------

export type OtaProvider = 'ctrip' | 'meituan' | 'fliggy' | 'qunar';
export type BookingType = 'flight' | 'train' | 'hotel' | 'ticket' | 'car_rental';
export type BookingStatus = 'pending' | 'redirected' | 'confirmed' | 'failed' | 'cancelled';

export interface BookingParams {
  date?: string;
  checkIn?: string;
  checkOut?: string;
  passengers?: number;
  seatClass?: string;
  [key: string]: unknown;
}

export interface CreateBookingInput {
  tripId: string;
  waypointId?: string;
  type: BookingType;
  provider: OtaProvider;
  productId: string;
  params: BookingParams;
  price: { amount: number; currency: string };
  couponApplied?: string;
}

export interface BookingRecord {
  id: string;
  tripId: string;
  waypointId?: string;
  type: BookingType;
  provider: OtaProvider;
  productId: string;
  params: BookingParams;
  status: BookingStatus;
  price: { amount: number; currency: string };
  couponApplied?: string;
  deepLink: string;
  fallbackUrl: string;
  attemptCount: number;
  externalOrderId?: string;
  confirmationCode?: string;
  createdAt: string;
}

// ---------- Booking Executor ----------

export class BookingExecutor {
  /**
   * 创建预订记录并生成深度链接 + H5 回退链接。
   */
  async createBooking(input: CreateBookingInput): Promise<BookingRecord> {
    const deepLink = generateDeepLink(input.provider, input.type, input.productId, input.params);
    const fallbackUrl = generateFallbackUrl(input.provider, input.type, input.productId, input.params);

    const booking: BookingRecord = {
      id: crypto.randomUUID(),
      tripId: input.tripId,
      waypointId: input.waypointId,
      type: input.type,
      provider: input.provider,
      productId: input.productId,
      params: input.params,
      status: 'pending',
      price: input.price,
      couponApplied: input.couponApplied,
      deepLink,
      fallbackUrl,
      attemptCount: 0,
      createdAt: new Date().toISOString(),
    };

    // TODO: 持久化到数据库（BookingRepo）
    return booking;
  }

  /**
   * 查找行程中受影响的预订（状态为 pending/redirected/confirmed）。
   * 用于重规划时计算需要取消/改签的预订。
   */
  async findAffected(tripId: string): Promise<BookingRecord[]> {
    // TODO: 从 BookingRepo 查询
    // 当前返回空数组，Task 12 集成测试时接入真实数据
    void tripId;
    return [];
  }

  /**
   * 标记预订为已跳转（用户点击了深度链接）。
   */
  async markRedirected(bookingId: string): Promise<void> {
    // TODO: BookingRepo.updateStatus(bookingId, 'redirected')
    void bookingId;
  }

  /**
   * 确认预订（OTA 回跳后调用）。
   */
  async confirmBooking(bookingId: string, externalOrderId: string, confirmationCode?: string): Promise<void> {
    // TODO: BookingRepo.confirmBooking(...)
    void bookingId;
    void externalOrderId;
    void confirmationCode;
  }

  /**
   * 记录失败尝试。
   */
  async recordFailedAttempt(bookingId: string): Promise<number> {
    // TODO: BookingRepo.incrementAttemptCount(bookingId)
    void bookingId;
    return 1;
  }
}
