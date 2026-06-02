/**
 * ErrorBanner — 中文用户可读错误提示 + 恢复按钮。
 *
 * 用于在页面顶部展示网络错误、业务错误等，
 * 提供"重试"按钮让用户恢复操作。
 *
 * Validates: Requirements 15.D.14
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

// ---------- Types ----------

export interface ErrorBannerProps {
  /** 错误消息（中文） */
  message: string;
  /** 错误分类（用于样式区分） */
  category?: 'NETWORK' | 'VALIDATION' | 'PERMISSION' | 'BILLING' | 'INTERNAL' | string;
  /** 重试回调 */
  onRetry?: () => void;
  /** 关闭回调 */
  onDismiss?: () => void;
  /** 是否可见 */
  visible?: boolean;
}

// ---------- Category → 中文映射 ----------

const CATEGORY_LABELS: Record<string, string> = {
  NETWORK: '网络异常',
  VALIDATION: '输入有误',
  PERMISSION: '权限不足',
  BILLING: '计费异常',
  DEEP_LINK: '跳转失败',
  PARTNER: '合作服务异常',
  INTERNAL: '服务异常',
};

// ---------- Component ----------

export function ErrorBanner({
  message,
  category,
  onRetry,
  onDismiss,
  visible = true,
}: ErrorBannerProps): React.JSX.Element | null {
  if (!visible) return null;

  const categoryLabel = category ? CATEGORY_LABELS[category] ?? '错误' : '错误';

  return (
    <View style={styles.container} accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <View style={styles.content}>
        <Text style={styles.categoryLabel}>{categoryLabel}</Text>
        <Text style={styles.message} numberOfLines={2}>
          {message}
        </Text>
      </View>

      <View style={styles.actions}>
        {onRetry && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={onRetry}
            accessibilityLabel="重试"
            accessibilityRole="button"
          >
            <Text style={styles.retryText}>重试</Text>
          </TouchableOpacity>
        )}
        {onDismiss && (
          <TouchableOpacity
            style={styles.dismissButton}
            onPress={onDismiss}
            accessibilityLabel="关闭"
            accessibilityRole="button"
          >
            <Text style={styles.dismissText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 8,
  },
  content: {
    flex: 1,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 2,
  },
  message: {
    fontSize: 14,
    color: '#7F1D1D',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  retryButton: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  dismissButton: {
    padding: 4,
  },
  dismissText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
});
