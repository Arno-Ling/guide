/**
 * ReplanScreen — 动态重规划 Screen。
 *
 * 展示新方案、受影响预订、损失金额、"确认" / "忽略"按钮。
 *
 * Validates: Requirements 6.1, 6.5
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

// ---------- Types ----------

export interface ReplanOption {
  mode: string;
  estimatedCost: number;
  estimatedDurationMin: number;
  provider?: string;
  departureTime?: string;
}

export interface ReplanScreenProps {
  tripId: string;
  options: ReplanOption[];
  affectedBookingCount: number;
  estimatedLossAmount: number;
  triggerReason: string;
  onConfirm: (selectedOption: ReplanOption) => void;
  onIgnore: () => void;
}

// ---------- Mode Labels ----------

const MODE_LABELS: Record<string, string> = {
  flight: '✈️ 飞机',
  train: '🚄 高铁',
  self_drive: '🚗 自驾',
  taxi: '🚕 打车',
  public: '🚌 公交',
  rv: '🚐 房车',
};

// ---------- Component ----------

export function ReplanScreen({
  options,
  affectedBookingCount,
  estimatedLossAmount,
  triggerReason,
  onConfirm,
  onIgnore,
}: ReplanScreenProps): React.JSX.Element {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectedOption = options[selectedIndex];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 触发原因 */}
      <View style={styles.alertBanner}>
        <Text style={styles.alertIcon}>⚠️</Text>
        <Text style={styles.alertText}>{triggerReason}</Text>
      </View>

      <Text style={styles.title}>建议重新规划</Text>

      {/* 损失提示 */}
      {affectedBookingCount > 0 && (
        <View style={styles.lossCard}>
          <Text style={styles.lossTitle}>受影响预订</Text>
          <Text style={styles.lossDetail}>
            {affectedBookingCount} 个预订需要取消/改签
          </Text>
          {estimatedLossAmount > 0 && (
            <Text style={styles.lossAmount}>
              预计损失：¥{estimatedLossAmount}
            </Text>
          )}
        </View>
      )}

      {/* 方案列表 */}
      <Text style={styles.sectionTitle}>可选方案</Text>

      {options.length === 0 ? (
        <Text style={styles.noOptions}>暂无可用方案，请稍后重试</Text>
      ) : (
        options.map((option, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.optionCard, selectedIndex === index && styles.optionCardSelected]}
            onPress={() => setSelectedIndex(index)}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedIndex === index }}
          >
            <View style={styles.optionHeader}>
              <Text style={styles.optionMode}>
                {MODE_LABELS[option.mode] ?? option.mode}
              </Text>
              {selectedIndex === index && (
                <Text style={styles.selectedBadge}>已选</Text>
              )}
            </View>
            <View style={styles.optionMeta}>
              <Text style={styles.optionCost}>¥{option.estimatedCost}</Text>
              <Text style={styles.optionDuration}>
                约 {Math.round(option.estimatedDurationMin / 60)} 小时
              </Text>
              {option.departureTime && (
                <Text style={styles.optionTime}>{option.departureTime}</Text>
              )}
            </View>
          </TouchableOpacity>
        ))
      )}

      {/* 操作按钮 */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.confirmButton, !selectedOption && styles.confirmDisabled]}
          onPress={() => selectedOption && onConfirm(selectedOption)}
          disabled={!selectedOption}
          accessibilityLabel="确认重规划"
          accessibilityRole="button"
        >
          <Text style={styles.confirmText}>确认重规划</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.ignoreButton}
          onPress={onIgnore}
          accessibilityLabel="忽略建议"
          accessibilityRole="button"
        >
          <Text style={styles.ignoreText}>忽略，继续原计划</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  alertBanner: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7',
    borderRadius: 10, padding: 12, marginBottom: 20,
  },
  alertIcon: { fontSize: 18, marginRight: 8 },
  alertText: { flex: 1, fontSize: 14, color: '#92400E' },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 16 },
  lossCard: {
    backgroundColor: '#FEF2F2', borderRadius: 10, padding: 14,
    marginBottom: 20, borderWidth: 1, borderColor: '#FECACA',
  },
  lossTitle: { fontSize: 14, fontWeight: '600', color: '#DC2626', marginBottom: 4 },
  lossDetail: { fontSize: 14, color: '#7F1D1D' },
  lossAmount: { fontSize: 16, fontWeight: '700', color: '#DC2626', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12 },
  noOptions: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 20 },
  optionCard: {
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 2, borderColor: '#E5E7EB',
  },
  optionCardSelected: { borderColor: '#3B82F6', backgroundColor: '#EFF6FF' },
  optionHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  optionMode: { fontSize: 16, fontWeight: '600', color: '#111827' },
  selectedBadge: {
    fontSize: 12, color: '#3B82F6', fontWeight: '600',
    backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6,
  },
  optionMeta: { flexDirection: 'row', gap: 16 },
  optionCost: { fontSize: 15, fontWeight: '700', color: '#059669' },
  optionDuration: { fontSize: 14, color: '#6B7280' },
  optionTime: { fontSize: 14, color: '#6B7280' },
  actions: { marginTop: 24, gap: 12 },
  confirmButton: {
    backgroundColor: '#3B82F6', borderRadius: 12, paddingVertical: 16, alignItems: 'center',
  },
  confirmDisabled: { opacity: 0.5 },
  confirmText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  ignoreButton: {
    backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#D1D5DB',
  },
  ignoreText: { color: '#6B7280', fontSize: 16 },
});
