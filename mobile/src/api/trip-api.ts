/**
 * Trip API — RTK Query 行程相关接口。
 *
 * Validates: Requirements 1
 */

import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from './base-query';

export interface TripPlanSummary {
  id: string;
  title: string;
  status: string;
  startDate: string;
  endDate: string;
  destinationName: string;
  totalEstimatedCost: number;
  updatedAt: string;
}

export interface CreateTripRequest {
  originName: string;
  originLat: number;
  originLng: number;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  startDate: string;
  endDate: string;
  budgetTotal: number;
  fitnessLevel: string;
  transportPreference: string[];
  tripScale: 'long' | 'short';
}

export const tripApi = createApi({
  reducerPath: 'tripApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Trip'],
  endpoints: (builder) => ({
    /** 获取用户行程列表 */
    getTrips: builder.query<TripPlanSummary[], void>({
      query: () => '/api/trips',
      providesTags: ['Trip'],
    }),

    /** 获取行程详情 */
    getTripById: builder.query<unknown, string>({
      query: (id) => `/api/trips/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Trip', id }],
    }),

    /** 创建新行程规划 */
    createTrip: builder.mutation<unknown, CreateTripRequest>({
      query: (body) => ({
        url: '/api/trips',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Trip'],
    }),

    /** 确认行程 */
    confirmTrip: builder.mutation<unknown, string>({
      query: (id) => ({
        url: `/api/trips/${id}/confirm`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [{ type: 'Trip', id }],
    }),
  }),
});

export const {
  useGetTripsQuery,
  useGetTripByIdQuery,
  useCreateTripMutation,
  useConfirmTripMutation,
} = tripApi;
