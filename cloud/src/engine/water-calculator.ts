import type { Waypoint, FitnessLevel } from './types.js';

/**
 * 携水量算法 — computeWaterRecommendation。
 *
 * 公式：
 *   base = 500（每个活动基础量）
 *   if attraction && intensity >= 3: base += 200 * (intensity - 2)
 *   if rest: base = 250
 *   multiplier: low=1.2, medium=1.0, high=0.9
 *   result = round(base * multiplier + 100 * durationHours)
 *   return min(result, 2000)  // 单节点上限 2L
 *
 * Validates: Requirements 1.7
 */

export function computeWaterRecommendation(waypoint: Waypoint, fitness: FitnessLevel): number {
  let base = 500;

  // 景点且强度 >= 3 时增加
  if (waypoint.type === 'attraction' && waypoint.intensity >= 3) {
    base += 200 * (waypoint.intensity - 2);
  }

  // 休息点基础量较低
  if (waypoint.type === 'rest') {
    base = 250;
  }

  // 体能乘数
  let multiplier = 1.0;
  switch (fitness) {
    case 'low':
      multiplier = 1.2;
      break;
    case 'high':
      multiplier = 0.9;
      break;
    default:
      multiplier = 1.0;
  }

  // 时长加成
  const durationHours = computeDurationHours(waypoint.arrivalTime, waypoint.departureTime);
  const result = Math.round(base * multiplier + 100 * durationHours);

  // 单节点上限 2000ml
  return Math.min(result, 2000);
}

function computeDurationHours(arrival: string, departure: string): number {
  if (!arrival || !departure) return 1; // 默认 1 小时

  const arrivalMs = new Date(arrival).getTime();
  const departureMs = new Date(departure).getTime();

  if (isNaN(arrivalMs) || isNaN(departureMs)) return 1;

  const diffMs = departureMs - arrivalMs;
  return Math.max(0, diffMs / (1000 * 60 * 60));
}
