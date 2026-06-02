import type { TripPlan, FitnessLevel, Waypoint } from './types.js';

/**
 * 体能强度调整 — adjustByFitness。
 *
 * 低体能：单个 waypoint intensity ≤ 3、单日总和 ≤ 10
 * 中体能：单个 waypoint intensity ≤ 4、单日总和 ≤ 15
 * 高体能：无限制
 *
 * Validates: Requirements 1.6
 */

interface FitnessConstraints {
  maxSingleIntensity: 1 | 2 | 3 | 4 | 5;
  maxDailyTotal: number;
}

const CONSTRAINTS: Record<FitnessLevel, FitnessConstraints> = {
  low: { maxSingleIntensity: 3, maxDailyTotal: 10 },
  medium: { maxSingleIntensity: 4, maxDailyTotal: 15 },
  high: { maxSingleIntensity: 5, maxDailyTotal: 25 },
};

export function adjustByFitness(plan: TripPlan, fitness: FitnessLevel): TripPlan {
  const constraints = CONSTRAINTS[fitness];
  const adjustedWaypoints = adjustWaypoints(plan.waypoints, constraints);

  return {
    ...plan,
    waypoints: adjustedWaypoints,
  };
}

function adjustWaypoints(waypoints: Waypoint[], constraints: FitnessConstraints): Waypoint[] {
  // 按日期分组
  const byDay = groupByDay(waypoints);
  const result: Waypoint[] = [];

  for (const dayWaypoints of Object.values(byDay)) {
    let dailyTotal = 0;

    for (const wp of dayWaypoints) {
      let intensity = wp.intensity;

      // 约束 1：单个 waypoint 强度不超过上限
      if (intensity > constraints.maxSingleIntensity) {
        intensity = constraints.maxSingleIntensity;
      }

      // 约束 2：单日总和不超过上限
      if (dailyTotal + intensity > constraints.maxDailyTotal) {
        // 降低到刚好不超的值
        intensity = Math.max(1, constraints.maxDailyTotal - dailyTotal) as 1 | 2 | 3 | 4 | 5;
      }

      dailyTotal += intensity;

      result.push({
        ...wp,
        intensity: intensity as 1 | 2 | 3 | 4 | 5,
      });
    }
  }

  return result;
}

function groupByDay(waypoints: Waypoint[]): Record<string, Waypoint[]> {
  const groups: Record<string, Waypoint[]> = {};

  for (const wp of waypoints) {
    const day = wp.arrivalTime ? wp.arrivalTime.slice(0, 10) : 'unknown';
    if (!groups[day]) groups[day] = [];
    groups[day].push(wp);
  }

  return groups;
}
