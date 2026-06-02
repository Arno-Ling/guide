/**
 * CareNotification — 关怀提示 UI。
 *
 * 非侵入卡片，"我没事" + "需要帮助"（后者触发紧急救助）。
 *
 * Validates: Requirements 7.4
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

// ---------- Types ----------

export interface CareNotificationProps {
  /** 不动时长（分钟） */
  stationaryMinutes: number;
  /** 用户确认没事 */
  onImFine: () => void;
  /** 用户需要帮助 → 触发紧急救助 */
  onNeedHelp: () => void;
  visible?: boolean;
}

// ---------- Component ----------

export function CareNotification({
  stationaryMinutes,
  onImFine,
  onNeedHelp,
  visible = true,
}: CareNotificationProps): React.JSX.Element | null {
  if (!visible) return null;

  return (
    <View
      style={styles.container}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      {/* 图标 */}
      <Text style={styles.icon}>💙</Text>

      {/* 内容 */}
      <View style={styles.content}>
        <Text style={styles.title}>你还好吗？</Text>
        <Text style={styles.message}>
          你已经 {stationaryMinutes} 分钟没有移动了，需要帮助吗？
        </Text>
      </View>

      {/* 操作按钮 */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.fineButton}
          onPress={onImFine}
          accessibilityLabel="我没事"
          accessibilityRole="button"
        >
          <Text style={styles.fineText}>我没事</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.helpButton}
          onPress={onNeedHelp}
          accessibilityLabel="需要帮助"
          accessibilityRole="button"
        >
          <Text style={styles.helpText}>需要帮助</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  icon: { fontSize: 24, marginRight: 10 },
  content: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: '#1E40AF', marginBottom: 2 },
  message: { fontSize: 13, color: '#3B82F6', lineHeight: 18 },
  actions: { flexDirection: 'column', gap: 6, marginLeft: 10 },
  fineButton: {
    backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 12,
    paddingVertical: 6, borderWidth: 1, borderColor: '#BFDBFE',
  },
  fineText: { fontSize: 13, color: '#3B82F6', fontWeight: '600' },
  helpButton: {
    backgroundColor: '#EF4444', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  helpText: { fontSize: 13, color: '#FFFFFF', fontWeight: '600' },
});
