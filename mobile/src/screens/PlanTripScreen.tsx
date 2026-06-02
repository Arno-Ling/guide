/**
 * PlanTripScreen — 规划 Screen（输入预算/目的地/偏好）。
 *
 * 体能等级选择、预算明细、出行方式偏好。
 *
 * Validates: Requirements 1.1, 1.6
 */

import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useCreateTripMutation } from '../api/trip-api';

// ---------- Types ----------

interface PlanTripScreenProps {
  onTripCreated: (tripId: string) => void;
}

type FitnessLevel = 'low' | 'medium' | 'high';
type TransportMode = 'self_drive' | 'rv' | 'taxi' | 'public' | 'flight' | 'train';

// ---------- Component ----------

export function PlanTripScreen({ onTripCreated }: PlanTripScreenProps): React.JSX.Element {
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState('');
  const [fitness, setFitness] = useState<FitnessLevel>('medium');
  const [transports, setTransports] = useState<TransportMode[]>(['self_drive', 'train']);

  const [createTrip, { isLoading }] = useCreateTripMutation();

  const handleSubmit = async () => {
    if (!destination || !startDate || !budget) return;

    try {
      const result = await createTrip({
        originName: '当前位置',
        originLat: 39.9042,
        originLng: 116.4074,
        destinationName: destination,
        destinationLat: 0,
        destinationLng: 0,
        startDate,
        endDate: endDate || startDate,
        budgetTotal: Number(budget),
        fitnessLevel: fitness,
        transportPreference: transports,
        tripScale: endDate && endDate !== startDate ? 'long' : 'short',
      }).unwrap();

      onTripCreated((result as { id: string }).id);
    } catch {
      // 错误由 ErrorBanner 处理
    }
  };

  const toggleTransport = (mode: TransportMode) => {
    setTransports((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>规划新行程</Text>

      {/* 目的地 */}
      <View style={styles.field}>
        <Text style={styles.label}>目的地</Text>
        <TextInput
          style={styles.input}
          value={destination}
          onChangeText={setDestination}
          placeholder="输入目的地城市或景点"
          accessibilityLabel="目的地输入框"
        />
      </View>

      {/* 日期 */}
      <View style={styles.row}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>出发日期</Text>
          <TextInput
            style={styles.input}
            value={startDate}
            onChangeText={setStartDate}
            placeholder="YYYY-MM-DD"
            accessibilityLabel="出发日期"
          />
        </View>
        <View style={[styles.field, { flex: 1, marginLeft: 12 }]}>
          <Text style={styles.label}>返回日期</Text>
          <TextInput
            style={styles.input}
            value={endDate}
            onChangeText={setEndDate}
            placeholder="YYYY-MM-DD"
            accessibilityLabel="返回日期"
          />
        </View>
      </View>

      {/* 预算 */}
      <View style={styles.field}>
        <Text style={styles.label}>总预算（元）</Text>
        <TextInput
          style={styles.input}
          value={budget}
          onChangeText={setBudget}
          placeholder="例如 5000"
          keyboardType="numeric"
          accessibilityLabel="预算输入框"
        />
      </View>

      {/* 体能等级 */}
      <View style={styles.field}>
        <Text style={styles.label}>体能等级</Text>
        <View style={styles.chipRow}>
          {(['low', 'medium', 'high'] as FitnessLevel[]).map((level) => (
            <TouchableOpacity
              key={level}
              style={[styles.chip, fitness === level && styles.chipActive]}
              onPress={() => setFitness(level)}
              accessibilityRole="radio"
              accessibilityState={{ selected: fitness === level }}
            >
              <Text style={[styles.chipText, fitness === level && styles.chipTextActive]}>
                {{ low: '低（轻松）', medium: '中（适度）', high: '高（挑战）' }[level]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 出行方式偏好 */}
      <View style={styles.field}>
        <Text style={styles.label}>出行方式偏好（可多选）</Text>
        <View style={styles.chipRow}>
          {([
            { key: 'self_drive', label: '自驾' },
            { key: 'train', label: '高铁' },
            { key: 'flight', label: '飞机' },
            { key: 'public', label: '公交' },
            { key: 'rv', label: '房车' },
            { key: 'taxi', label: '打车' },
          ] as { key: TransportMode; label: string }[]).map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              style={[styles.chip, transports.includes(key) && styles.chipActive]}
              onPress={() => toggleTransport(key)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: transports.includes(key) }}
            >
              <Text style={[styles.chipText, transports.includes(key) && styles.chipTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 提交 */}
      <TouchableOpacity
        style={[styles.submitButton, isLoading && styles.submitDisabled]}
        onPress={handleSubmit}
        disabled={isLoading || !destination || !startDate || !budget}
        accessibilityLabel="开始规划"
        accessibilityRole="button"
      >
        <Text style={styles.submitText}>{isLoading ? '规划中...' : '开始规划'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 24 },
  field: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  input: {
    backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#D1D5DB',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827',
  },
  row: { flexDirection: 'row' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB',
  },
  chipActive: { backgroundColor: '#EFF6FF', borderColor: '#3B82F6' },
  chipText: { fontSize: 13, color: '#6B7280' },
  chipTextActive: { color: '#3B82F6', fontWeight: '600' },
  submitButton: {
    backgroundColor: '#3B82F6', borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', marginTop: 12,
  },
  submitDisabled: { opacity: 0.6 },
  submitText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
});
