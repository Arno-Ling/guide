/**
 * ProfileScreen — "我的"页面。
 *
 * 包含：最近行程列表、账号信息、设置入口。
 */

import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { useGetTripsQuery, type TripPlanSummary } from '../api/trip-api';

interface ProfileScreenProps {
  onNavigateToTrip: (tripId: string) => void;
  onNavigateToPlan: () => void;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  draft:       { label: '草稿',   color: '#D97706', bg: '#FEF3C7' },
  confirmed:   { label: '已确认', color: '#059669', bg: '#D1FAE5' },
  in_progress: { label: '进行中', color: '#2563EB', bg: '#DBEAFE' },
  completed:   { label: '已完成', color: '#6B7280', bg: '#F3F4F6' },
  cancelled:   { label: '已取消', color: '#DC2626', bg: '#FEE2E2' },
};

export function ProfileScreen({ onNavigateToTrip, onNavigateToPlan }: ProfileScreenProps): React.JSX.Element {
  const { data: trips, isLoading, refetch } = useGetTripsQuery();

  return (
    <View style={styles.container}>
      {/* 用户信息头部 */}
      <View style={styles.userHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>旅</Text>
        </View>
        <View>
          <Text style={styles.userName}>旅行者</Text>
          <Text style={styles.userSub}>Free 版 · 本月剩余 2 次规划</Text>
        </View>
      </View>

      {/* 快捷操作 */}
      <View style={styles.quickRow}>
        <TouchableOpacity style={styles.quickItem} onPress={onNavigateToPlan} accessibilityRole="button">
          <Text style={styles.quickIcon}>🗺️</Text>
          <Text style={styles.quickLabel}>新规划</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickItem} accessibilityRole="button">
          <Text style={styles.quickIcon}>📋</Text>
          <Text style={styles.quickLabel}>我的预订</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickItem} accessibilityRole="button">
          <Text style={styles.quickIcon}>🚨</Text>
          <Text style={styles.quickLabel}>紧急联系</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickItem} accessibilityRole="button">
          <Text style={styles.quickIcon}>⚙️</Text>
          <Text style={styles.quickLabel}>设置</Text>
        </TouchableOpacity>
      </View>

      {/* 最近行程 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>最近行程</Text>
          <TouchableOpacity onPress={() => refetch()} accessibilityRole="button">
            <Text style={styles.refreshBtn}>刷新</Text>
          </TouchableOpacity>
        </View>

        {isLoading && (
          <Text style={styles.loadingText}>加载中...</Text>
        )}

        {!isLoading && (!trips || trips.length === 0) && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🗺️</Text>
            <Text style={styles.emptyText}>还没有行程</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={onNavigateToPlan} accessibilityRole="button">
              <Text style={styles.emptyBtnText}>开始规划</Text>
            </TouchableOpacity>
          </View>
        )}

        {trips && trips.length > 0 && (
          <FlatList
            data={trips}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <TripCard trip={item} onPress={() => onNavigateToTrip(item.id)} />}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </View>
  );
}

function TripCard({ trip, onPress }: { trip: TripPlanSummary; onPress: () => void }): React.JSX.Element {
  const status = STATUS_CONFIG[trip.status] ?? STATUS_CONFIG.draft;

  return (
    <TouchableOpacity style={styles.tripCard} onPress={onPress} accessibilityRole="button">
      <View style={styles.tripCardLeft}>
        <Text style={styles.tripTitle} numberOfLines={1}>{trip.title}</Text>
        <Text style={styles.tripDates}>{trip.startDate} ~ {trip.endDate}</Text>
        <Text style={styles.tripCost}>预估 ¥{trip.totalEstimatedCost}</Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  userHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#3B82F6', paddingTop: 60, paddingBottom: 24, paddingHorizontal: 20,
  },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 22, color: '#FFFFFF', fontWeight: '700' },
  userName: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  userSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  quickRow: {
    flexDirection: 'row', backgroundColor: '#FFFFFF',
    paddingVertical: 16, paddingHorizontal: 8,
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  quickItem: { flex: 1, alignItems: 'center', gap: 4 },
  quickIcon: { fontSize: 22 },
  quickLabel: { fontSize: 12, color: '#374151', fontWeight: '500' },
  section: { flex: 1, padding: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111827' },
  refreshBtn: { fontSize: 14, color: '#3B82F6' },
  loadingText: { color: '#6B7280', textAlign: 'center', marginTop: 20 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyText: { fontSize: 16, color: '#6B7280', marginBottom: 16 },
  emptyBtn: { backgroundColor: '#3B82F6', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 10 },
  emptyBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  tripCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  tripCardLeft: { flex: 1, marginRight: 10 },
  tripTitle: { fontSize: 15, fontWeight: '600', color: '#111827', marginBottom: 4 },
  tripDates: { fontSize: 13, color: '#6B7280', marginBottom: 2 },
  tripCost: { fontSize: 13, fontWeight: '500', color: '#059669' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
});
