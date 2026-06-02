/**
 * HomeScreen — 首页。
 *
 * 展示最近行程、快捷入口（新规划、附近推荐）。
 *
 * Validates: Requirements 1.4
 */

import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useGetTripsQuery, type TripPlanSummary } from '../api/trip-api';

// ---------- Types ----------

interface HomeScreenProps {
  onNavigateToPlan: () => void;
  onNavigateToTrip: (tripId: string) => void;
}

// ---------- Component ----------

export function HomeScreen({ onNavigateToPlan, onNavigateToTrip }: HomeScreenProps): React.JSX.Element {
  const { data: trips, isLoading, error } = useGetTripsQuery();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>你好，旅行者 👋</Text>
        <Text style={styles.subtitle}>准备好下一次出发了吗？</Text>
      </View>

      {/* 快捷入口 */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.primaryAction}
          onPress={onNavigateToPlan}
          accessibilityLabel="开始新规划"
          accessibilityRole="button"
        >
          <Text style={styles.primaryActionText}>🗺️ 开始新规划</Text>
        </TouchableOpacity>
      </View>

      {/* 最近行程 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>最近行程</Text>

        {isLoading && <Text style={styles.loadingText}>加载中...</Text>}
        {error && <Text style={styles.errorText}>加载失败，请下拉刷新</Text>}

        {trips && trips.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>还没有行程</Text>
            <Text style={styles.emptySubtext}>点击上方按钮开始你的第一次规划</Text>
          </View>
        )}

        {trips && trips.length > 0 && (
          <FlatList
            data={trips}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TripCard trip={item} onPress={() => onNavigateToTrip(item.id)} />
            )}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </View>
  );
}

// ---------- Sub-components ----------

function TripCard({ trip, onPress }: { trip: TripPlanSummary; onPress: () => void }): React.JSX.Element {
  const statusLabels: Record<string, string> = {
    draft: '草稿',
    confirmed: '已确认',
    in_progress: '进行中',
    completed: '已完成',
    cancelled: '已取消',
  };

  return (
    <TouchableOpacity style={styles.tripCard} onPress={onPress} accessibilityRole="button">
      <View style={styles.tripCardHeader}>
        <Text style={styles.tripTitle} numberOfLines={1}>{trip.title}</Text>
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>{statusLabels[trip.status] ?? trip.status}</Text>
        </View>
      </View>
      <Text style={styles.tripDates}>{trip.startDate} ~ {trip.endDate}</Text>
      <Text style={styles.tripCost}>预估 ¥{trip.totalEstimatedCost}</Text>
    </TouchableOpacity>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
  greeting: { fontSize: 26, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 15, color: '#6B7280', marginTop: 4 },
  quickActions: { paddingHorizontal: 20, marginBottom: 24 },
  primaryAction: {
    backgroundColor: '#3B82F6', borderRadius: 12, paddingVertical: 16, alignItems: 'center',
  },
  primaryActionText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  section: { flex: 1, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 12 },
  loadingText: { color: '#6B7280', textAlign: 'center', marginTop: 20 },
  errorText: { color: '#EF4444', textAlign: 'center', marginTop: 20 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyText: { fontSize: 16, color: '#6B7280' },
  emptySubtext: { fontSize: 14, color: '#9CA3AF', marginTop: 4 },
  tripCard: {
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  tripCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tripTitle: { fontSize: 16, fontWeight: '600', color: '#111827', flex: 1 },
  statusBadge: { backgroundColor: '#EFF6FF', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 12, color: '#3B82F6', fontWeight: '500' },
  tripDates: { fontSize: 13, color: '#6B7280', marginBottom: 4 },
  tripCost: { fontSize: 14, fontWeight: '500', color: '#059669' },
});
