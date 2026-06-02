/**
 * RTK Query Base Query — 带鉴权 + 401 自动刷新。
 *
 * Validates: Requirements 1, 2, 3, 4
 */

import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { API_BASE_URL } from '../config/dev';
import { getValidAccessToken, refreshAccessToken } from '../services/auth-client';

/**
 * 基础 query（附带 Authorization header）。
 */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: async (headers) => {
    const token = await getValidAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

/**
 * 带自动 401 刷新的 Base Query。
 *
 * 流程：
 * 1. 发起请求
 * 2. 如果返回 401，尝试刷新 Token
 * 3. 刷新成功后重试原请求
 * 4. 刷新失败则返回 401 错误
 */
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // 尝试刷新 Token
    const newToken = await refreshAccessToken();

    if (newToken) {
      // 刷新成功，重试原请求
      result = await rawBaseQuery(args, api, extraOptions);
    }
    // 刷新失败，返回原始 401 错误（由 UI 层处理跳转登录）
  }

  return result;
};
