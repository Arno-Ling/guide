/**
 * TripDetailScreen — Trip_Plan 详情 Screen。
 *
 * 时间线展示 waypoints + 推荐理由 + "一键确认"按钮。
 *
 * Validates: Requirements 1.4, 15.D.13
 */

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useGetTripByIdQuery, useConfirmTripMutation } from '../api/trip-api';

// ---------- Types ----------

interface TripDetailScreenProps {
  tripId: string;
  onConfirmed: () => void;
  onEdit: () => void;
}

interface WaypointData {
  id: string;
  order: number;
  type: string;
  locationName: string;
  arrivalTime: string;
  departureTime: string;
  estimatedCost: number;
  waterRecommendationMl: number;
  intensity: number;
}

// ---------- Component ----------

export function TripDetailScreen({ tripId, onConfirmed, onEdit }: TripDetailScreenProps): React.JSX.Element {
  const { data: trip, isLoading } = useGetTripByIdQuery(tripId);
  const [confirmTrip, { isLoading: isConfirming }] = useConfirmTripMutation();

  const handleConfirm = async () => {
    try {
      await confirmTrip(tripId).unwrap();
      onConfirmed();
    } catch {
      // ErrorBanner 处理
    }
  };

  if (isLoading || !trip) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>加载行程详情...</Text>
      </View>
    );
  }

  const tripData = trip as {
    title: string;
    recommendationReason: string;
    totalEstimatedCost: number;
    totalWaterRecommendationMl: number;
    waypoints: WaypointData[];
    status: string;
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* 标题与推荐理由 */}
      <Text style={styles.title}>{tripData.title}</Text>
      <View style={styles.reasonCard}>
        <Text style={styles.reasonLabel}>💡 推荐理由</Text>
        <Text style={styles.reasonText}>{tripData.recommendationReason}</Text>
      </View>

      {/* 费用与携水量概览 */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>¥{tripData.totalEstimatedCost}</Text>
          <Text style={styles.summaryLabel}>预估总费用</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{tripData.totalWaterRecommendationMl}ml</Text>
          <Text style={styles.summaryLabel}>建议携水量</Text>
        </View>
      </View>

      {/* 时间线 */}
      <Text style={styles.sectionTitle}>行程安排</Text>
      {tripData.waypoints?.map((wp, index) => (
        <WaypointCard key={wp.id} waypoint={wp} isLast={index === tripData.waypoints.length - 1} />
      ))}

      {/* 操作按钮 */}
      {tripData.status === 'draft' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleConfirm}
            disabled={isConfirming}
            accessibilityLabel="一键确认"
            accessibilityRole="button"
          >
            <Text style={styles.confirmText}>{isConfirming ? '确认中...' : '✓ 一键确认'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.editButton}
            onPress={onEdit}
            accessibilityLabel="修改行程"
            accessibilityRole="button"
          >
            <Text style={styles.editText}>修改行程</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

// ---------- Sub-components ----------

const TYPE_ICONS: Record<string, string> = {
  transit: '🚗',
  lodging: '🏨',
  attraction: '🏛️',
  meal: '🍜',
  rest: '☕',
};

function WaypointCard({ waypoint, isLast }: { waypoint: WaypointData; isLast: boolean }): React.JSX.Element {
  const icon = TYPE_ICONS[waypoint.type] ?? '📍';
  const time = waypoint.arrivalTime ? new Date(waypoint.arrivalTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <View style={styles.waypointRow}>
      {/* 时间线连接线 */}
      <View style={styles.timeline}>
        <View style={styles.timelineDot} />
        {!isLast && <View style={styles.timelineLine} />}
      </View>

      {/* 内容 */}
      <View style={styles.waypointContent}>
        <View style={styles.waypointHeader}>
          <Text style={styles.waypointIcon}>{icon}</Text>
          <Text style={styles.waypointName}>{waypoint.locationName}</Text>
          <Text style={styles.waypointTime}>{time}</Text>
        </View>
        <View style={styles.waypointMeta}>
          {waypoint.estimatedCost > 0 && (
            <Text style={styles.metaText}>¥{waypoint.estimatedCost}</Text>
          )}
          {waypoint.waterRecommendationMl > 0 && (
            <Text style={styles.metaText}>💧{waypoint.waterRecommendationMl}ml</Text>
          )}
          <Text style={styles.metaText}>强度 {'●'.repeat(waypoint.intensity)}{'○'.repeat(5 - waypoint.intensity)}</Text>
        </View>
      </View>
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 20, paddingTop: 60, paddingBottom: 40 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: '#6B7280', fontSize: 16 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', marginBottom: 16 },
  reasonCard: { backgroundColor: '#FEF3C7', borderRadius: 10, padding: 14, marginBottom: 20 },
  reasonLabel: { fontSize: 13, fontWeight: '600', color: '#92400E', marginBottom: 4 },
  reasonText: { fontSize: 14, color: '#78350F', lineHeight: 20 },
  summaryRow: { flexDirection: 'row', marginBottom: 24, gap: 12 },
  summaryItem: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 10, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  summaryValue: { fontSize: 18, fontWeight: '700', color: '#111827' },
  summaryLabel: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 16 },
  waypointRow: { flexDirection: 'row', marginBottom: 4 },
  timeline: { width: 24, alignItems: 'center' },
  timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#3B82F6', marginTop: 6 },
  timelineLine: { width: 2, flex: 1, backgroundColor: '#D1D5DB', marginTop: 4 },
  waypointContent: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 10, padding: 12, marginLeft: 8, marginBottom: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  waypointHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  waypointIcon: { fontSize: 16, marginRight: 6 },
  waypointName: { flex: 1, fontSize: 15, fontWeight: '600', color: '#111827' },
  waypointTime: { fontSize: 12, color: '#6B7280' },
  waypointMeta: { flexDirection: 'row', gap: 12 },
  metaText: { fontSize: 12, color: '#6B7280' },
  actions: { marginTop: 24, gap: 12 },
  confirmButton: { backgroundColor: '#059669', borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  confirmText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  editButton: { backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#D1D5DB' },
  editText: { color: '#6B7280', fontSize: 16 },
});
