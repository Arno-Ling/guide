import type { TripPlan, UserHistory } from './types.js';

/**
 * 学习效应 — reducePromptDecisions。
 *
 * 过去 3 次规划中某字段都采用相同值 → 自动默认化，
 * 从展示的决策项中移除（减少用户需要确认的项目数）。
 *
 * Validates: Requirements 11.C.13
 */

/** 自动默认化阈值：连续 N 次相同值 */
const AUTO_DEFAULT_THRESHOLD = 3;

export function reducePromptDecisions(plan: TripPlan, userHistory: UserHistory): TripPlan {
  if (!userHistory || !userHistory.pastChoices || userHistory.pastChoices.length === 0) {
    return plan;
  }

  // 找出可以自动默认化的字段
  const autoDefaults = findAutoDefaultFields(userHistory);

  if (autoDefaults.size === 0) {
    return plan;
  }

  // 应用自动默认值到 plan（标记哪些字段已自动填充）
  const updatedPlan = { ...plan };

  // 如果用户过去 3 次都选了同一个 transport，自动填充
  const transportDefault = getConsistentValue(userHistory.pastChoices, 'recommendedTransport');
  if (transportDefault !== undefined && autoDefaults.has('recommendedTransport')) {
    updatedPlan.recommendedTransport = transportDefault as TripPlan['recommendedTransport'];
    updatedPlan.recommendationReason = `基于您过去的偏好自动选择（学习效应）。${updatedPlan.recommendationReason}`;
  }

  // 如果用户过去 3 次都选了同一个 fitnessLevel
  const fitnessDefault = getConsistentValue(userHistory.pastChoices, 'fitnessLevel');
  if (fitnessDefault !== undefined && autoDefaults.has('fitnessLevel')) {
    updatedPlan.fitnessLevel = fitnessDefault as TripPlan['fitnessLevel'];
  }

  return updatedPlan;
}

/**
 * 从历史选择中找出连续 N 次相同值的字段。
 */
function findAutoDefaultFields(history: UserHistory): Set<string> {
  const defaults = new Set<string>();

  // 按字段分组
  const byField = new Map<string, unknown[]>();

  for (const choice of history.pastChoices) {
    if (!byField.has(choice.field)) {
      byField.set(choice.field, []);
    }
    byField.get(choice.field)!.push(choice.value);
  }

  // 检查每个字段最近 N 次是否一致
  for (const [field, values] of byField) {
    if (values.length >= AUTO_DEFAULT_THRESHOLD) {
      const recent = values.slice(-AUTO_DEFAULT_THRESHOLD);
      const allSame = recent.every((v) => JSON.stringify(v) === JSON.stringify(recent[0]));
      if (allSame) {
        defaults.add(field);
      }
    }
  }

  // 排除用户频繁手动修改的字段
  for (const field of history.manualOverrideFields) {
    defaults.delete(field);
  }

  return defaults;
}

/**
 * 获取某字段最近 N 次的一致值（如果一致的话）。
 */
function getConsistentValue(pastChoices: UserHistory['pastChoices'], field: string): unknown | undefined {
  const fieldChoices = pastChoices.filter((c) => c.field === field);

  if (fieldChoices.length < AUTO_DEFAULT_THRESHOLD) return undefined;

  const recent = fieldChoices.slice(-AUTO_DEFAULT_THRESHOLD);
  const firstValue = JSON.stringify(recent[0].value);
  const allSame = recent.every((c) => JSON.stringify(c.value) === firstValue);

  return allSame ? recent[0].value : undefined;
}
