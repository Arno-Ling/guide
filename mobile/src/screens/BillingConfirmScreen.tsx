/**
 * BillingConfirmScreen — 计费确认页面（深色科技风）。
 *
 * 展示费用明细（token / 平台费 / 总额）+ "确认扣款"按钮。
 * 未确认前不扣款。
 *
 * Validates: Requirements 11.14
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

const C = {
  bg: '#0D1117', panel: '#161B22', border: '#30363D',
  primary: '#6366F1', cyan: '#22D3EE', text: '#F0F6FC', muted: '#8B949E',
};

interface BillingItem {
  label: string;
  amount: number;
  note?: string;
}

interface BillingConfirmScreenProps {
  items: BillingItem[];
  totalCny: number;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function BillingConfirmScreen({
  items, totalCny, onConfirm, onCancel, isLoading,
}: BillingConfirmScreenProps): React.JSX.Element {
  return (
    <View style={s.container}>
      <Text style={s.title}>费用确认</Text>
      <Text style={s.subtitle}>确认后将从账户扣款</Text>

      <View style={s.card}>
        {items.map((item, i) => (
          <View key={i} style={[s.row, i < items.length - 1 && s.rowBorder]}>
            <View>
              <Text style={s.itemLabel}>{item.label}</Text>
              {item.note && <Text style={s.itemNote}>{item.note}</Text>}
            </View>
            <Text style={s.itemAmount}>¥{item.amount.toFixed(2)}</Text>
          </View>
        ))}
        <View style={[s.row, s.totalRow]}>
          <Text style={s.totalLabel}>合计</Text>
          <Text style={s.totalAmount}>¥{totalCny.toFixed(2)}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[s.confirmBtn, isLoading && s.btnDisabled]}
        onPress={onConfirm}
        disabled={isLoading}
        accessibilityRole="button"
        accessibilityLabel="确认扣款"
      >
        <Text style={s.confirmText}>{isLoading ? '处理中...' : '确认扣款'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.cancelBtn} onPress={onCancel} accessibilityRole="button">
        <Text style={s.cancelText}>取消</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, padding: 24, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: '700', color: C.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: C.muted, marginBottom: 28 },
  card: {
    backgroundColor: C.panel, borderRadius: 16,
    borderWidth: 1, borderColor: C.border, marginBottom: 24,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: C.border },
  itemLabel: { fontSize: 15, color: C.text },
  itemNote: { fontSize: 12, color: C.muted, marginTop: 2 },
  itemAmount: { fontSize: 15, color: C.text, fontWeight: '500' },
  totalRow: { backgroundColor: 'rgba(99,102,241,0.08)', borderRadius: 12 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: C.text },
  totalAmount: {
    fontSize: 20, fontWeight: '700', color: C.primary,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 6,
  },
  confirmBtn: {
    backgroundColor: C.primary, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginBottom: 12,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 10, elevation: 6,
  },
  btnDisabled: { opacity: 0.5 },
  confirmText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  cancelBtn: {
    backgroundColor: C.panel, borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', borderWidth: 1, borderColor: C.border,
  },
  cancelText: { color: C.muted, fontSize: 16 },
});
