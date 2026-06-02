/**
 * ManualBookingGuide — 手动预订指引 Screen。
 *
 * 当深度链接连续失败 2 次后展示此页面。
 * 展示商品 ID / 日期 / 人数 + "我已下单"按钮。
 *
 * Validates: Requirements 2.7
 */

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

// ---------- Types ----------

export interface ManualBookingGuideProps {
  /** 预订 ID */
  bookingId: string;
  /** OTA 提供商名称 */
  providerName: string;
  /** 商品 ID */
  productId: string;
  /** 预订参数 */
  params: {
    date?: string;
    checkIn?: string;
    checkOut?: string;
    passengers?: number;
    [key: string]: unknown;
  };
  /** H5 链接（供用户手动打开） */
  fallbackUrl: string;
  /** 用户确认已下单 */
  onConfirmBooked: () => void;
  /** 取消 */
  onCancel: () => void;
}

// ---------- Provider Display Names ----------

const PROVIDER_NAMES: Record<string, string> = {
  ctrip: '携程',
  meituan: '美团',
  fliggy: '飞猪',
  qunar: '去哪儿',
};

// ---------- Component ----------

export function ManualBookingGuide({
  bookingId,
  providerName,
  productId,
  params,
  fallbackUrl,
  onConfirmBooked,
  onCancel,
}: ManualBookingGuideProps): React.JSX.Element {
  const displayProvider = PROVIDER_NAMES[providerName] ?? providerName;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>手动预订指引</Text>
        <Text style={styles.subtitle}>
          自动跳转失败，请按以下信息在{displayProvider}中手动下单
        </Text>
      </View>

      {/* 预订信息卡片 */}
      <View style={styles.infoCard}>
        <InfoRow label="平台" value={displayProvider} />
        <InfoRow label="商品编号" value={productId} />
        {params.date && <InfoRow label="日期" value={params.date} />}
        {params.checkIn && <InfoRow label="入住" value={params.checkIn} />}
        {params.checkOut && <InfoRow label="退房" value={params.checkOut} />}
        {params.passengers && <InfoRow label="人数" value={String(params.passengers)} />}
        <InfoRow label="订单追踪号" value={bookingId.slice(0, 8)} />
      </View>

      {/* 操作步骤 */}
      <View style={styles.steps}>
        <Text style={styles.stepsTitle}>操作步骤：</Text>
        <StepItem number={1} text={`打开${displayProvider} App 或网页`} />
        <StepItem number={2} text="搜索上方商品编号" />
        <StepItem number={3} text="核对日期和人数后下单" />
        <StepItem number={4} text='完成后点击下方"我已下单"' />
      </View>

      {/* H5 链接提示 */}
      <View style={styles.linkHint}>
        <Text style={styles.linkText}>
          也可以直接访问网页版：{'\n'}
          <Text style={styles.linkUrl}>{fallbackUrl}</Text>
        </Text>
      </View>

      {/* 操作按钮 */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.confirmButton}
          onPress={onConfirmBooked}
          accessibilityLabel="我已下单"
          accessibilityRole="button"
        >
          <Text style={styles.confirmText}>我已下单</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={onCancel}
          accessibilityLabel="暂不预订"
          accessibilityRole="button"
        >
          <Text style={styles.cancelText}>暂不预订</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ---------- Sub-components ----------

function InfoRow({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} selectable>{value}</Text>
    </View>
  );
}

function StepItem({ number, text }: { number: number; text: string }): React.JSX.Element {
  return (
    <View style={styles.stepItem}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 20 },
  header: { marginBottom: 24 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#6B7280', lineHeight: 22 },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: { fontSize: 14, color: '#6B7280' },
  infoValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  steps: { marginBottom: 20 },
  stepsTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12 },
  stepItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  stepNumber: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#3B82F6', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stepText: { fontSize: 14, color: '#374151', flex: 1 },
  linkHint: {
    backgroundColor: '#EFF6FF', borderRadius: 8, padding: 12, marginBottom: 24,
  },
  linkText: { fontSize: 13, color: '#1E40AF', lineHeight: 20 },
  linkUrl: { textDecorationLine: 'underline' },
  actions: { gap: 12 },
  confirmButton: {
    backgroundColor: '#3B82F6', borderRadius: 10, paddingVertical: 14, alignItems: 'center',
  },
  confirmText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  cancelButton: {
    backgroundColor: '#FFFFFF', borderRadius: 10, paddingVertical: 14,
    alignItems: 'center', borderWidth: 1, borderColor: '#D1D5DB',
  },
  cancelText: { color: '#6B7280', fontSize: 16 },
});
