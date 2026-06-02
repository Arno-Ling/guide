/**
 * Booking API — RTK Query 预订相关接口。
 *
 * Validates: Requirements 2
 */

import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './base-query';

export interface BookingSummary {
  id: string;
  tripId: string;
  type: string;
  provider: string;
  status: string;
  price: number;
  deepLink: string;
  fallbackUrl: string;
  attemptCount: number;
  createdAt: string;
}

export interface ConfirmReturnRequest {
  bookingId: string;
  externalOrderId?: string;
  confirmationCode?: string;
  provider: string;
  status: 'confirmed' | 'failed' | 'cancelled';
}

export const bookingApi = createApi({
  reducerPath: 'bookingApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Booking'],
  endpoints: (builder) => ({
    /** 获取行程的预订列表 */
    getBookingsByTrip: builder.query<BookingSummary[], string>({
      query: (tripId) => `/api/trips/${tripId}/bookings`,
      providesTags: ['Booking'],
    }),

    /** 确认预订回跳 */
    confirmBookingReturn: builder.mutation<unknown, ConfirmReturnRequest>({
      query: ({ bookingId, ...body }) => ({
        url: `/api/bookings/${bookingId}/return`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Booking'],
    }),

    /** 标记已手动下单 */
    markManualBooked: builder.mutation<unknown, string>({
      query: (bookingId) => ({
        url: `/api/bookings/${bookingId}/manual-confirm`,
        method: 'POST',
      }),
      invalidatesTags: ['Booking'],
    }),
  }),
});

export const {
  useGetBookingsByTripQuery,
  useConfirmBookingReturnMutation,
  useMarkManualBookedMutation,
} = bookingApi;
