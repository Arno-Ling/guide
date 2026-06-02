/**
 * Redux Store 配置 — 注册 RTK Query API。
 */

import { configureStore } from '@reduxjs/toolkit';
import { tripApi } from '../api/trip-api';
import { bookingApi } from '../api/booking-api';

export const store = configureStore({
  reducer: {
    [tripApi.reducerPath]: tripApi.reducer,
    [bookingApi.reducerPath]: bookingApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .concat(tripApi.middleware)
      .concat(bookingApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
