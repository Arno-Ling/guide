/**
 * BookingListScreen — 预订列表 Screen。
 *
 * 每条 Booking 卡片显示调起按钮、H5 回退按钮、状态徽章。
 *
 * Validates: Requirements 2.1, 2.2
 */

import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useGetBookingsByTripQuery, type BookingSummary } from '../api/booking-api';
import { openDeepLink } from '../services/deep-link-handler';

// ---------- Types ----------

interface BookingListScreenProps {
  tripId: string;
  onManualGuide: (booking: BookingSummary) => void;
}

// ---------- Status Config ----------

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: '待预订', color: '#D97706', bg: '#FEF3C7' },
  redirected: { label: '已跳转', color: '#2563EB', bg: '#DBEAFE' },
  confirmed: { label: '已确认', color: '#059669', bg: '#D1FAE5' },
  failed: { label: '失败', color: '#DC2626', bg: '#FEE2E2' },
  cancelled: { label: '已取消', color: '#6B7280', bg: '#F3F4F6' },
};

const PROVIDER_NAMES: Record<string, string> = {
  ctrip: '携程',
  meituan: '美团',
  fliggy: '飞猪',
  qunar: '去哪儿',
};

const TYPE_NAMES: Record<string, string> = {
  flight: '机票',
  train: '火车票',
  hotel: '酒店',
  ticket: '门票',
  car_rental: '租车',
};

// ---------- Component ----------

export function BookingListScreen({ tripId, onManualGuide }: BookingListScreenProps): React.JSX.Element {
  const { data: bookings, isLoading } = useGetBookingsByTripQuery(tripId);

  const handleOpenDeepLink = async (booking: BookingSummary) => {
    const result = await openDeepLink({
      bookingId: booking.id,
      deepLink: booking.deepLink,
      fallbackUrl: booking.fallbackUrl,
      attemptCount: booking.attemptCount,
    });

    if (result.type === 'manual_guide') {
      onManualGuide(booking);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>加载预订列表...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>预订管理</Text>

      {(!bookings || bookings.length === 0) && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>暂无预订</Text>
        </View>
      )}

      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BookingCard
            booking={item}
            onOpen={() => handleOpenDeepLink(item)}
            onManualGuide={() => onManualGuide(item)}
          />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

// ---------- Sub-components ----------

function BookingCard({
  booking,
  onOpen,
  onManualGuide,
}: {
  booking: BookingSummary;
  onOpen: () => void;
  onManualGuide: () => void;
}): React.JSX.Element {
  const status = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
  const providerName = PROVIDER_NAMES[booking.provider] ?? booking.provider;
  const typeName = TYPE_NAMES[booking.type] ?? booking.type;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{typeName} · {providerName}</Text>
        <View style={[styles.badge, { backgroundColor: status.bg }]}>
          <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
        </View>
      </View>

      <Text style={styles.cardPrice}>¥{booking.price}</Text>

      {booking.status === 'pending' && (
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.openButton}
            onPress={onOpen}
            accessibilityLabel={`打开${providerName}预订`}
            accessibilityRole="button"
          >
            <Text style={styles.openButtonText}>去预订</Text>
          </TouchableOpacity>

          {booking.attemptCount >= 2 && (
            <TouchableOpacity
              style={styles.manualButton}
              onPress={onManualGuide}
              accessibilityLabel="手动指引"
              accessibilityRole="button"
            >
              <Text style={styles.manualButtonText}>手动指引</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB', paddingTop: 60 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', paddingHorizontal: 20, marginBottom: 16 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#6B7280', fontSize: 16 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontSize: 16, color: '#6B7280' },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  cardPrice: { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 12 },
  cardActions: { flexDirection: 'row', gap: 10 },
  openButton: { flex: 1, backgroundColor: '#3B82F6', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  openButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  manualButton: { backgroundColor: '#F3F4F6', borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  manualButtonText: { color: '#6B7280', fontSize: 14 },
});
