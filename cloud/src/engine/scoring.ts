import type { TripRequest, TransportMode, TransportRecommendation, TransportOption, Money } from './types.js';

/**
 * 4 维加权决策算法 — recommendTransport。
 *
 * 得分公式：
 *   score(mode) = w_budget * (1 - cost/budget.cap)
 *               + w_time   * (1 - duration/maxDuration)
 *               + w_pref   * prefMatch(mode, preference)
 *               + w_fit    * fitnessMatch(mode, fitness)
 *
 * 默认权重：w_budget=0.35, w_time=0.25, w_pref=0.25, w_fit=0.15
 *
 * Validates: Requirements 1.3, 1.5
 */

// ---------- Weights ----------

const W_BUDGET = 0.35;
const W_TIME = 0.25;
const W_PREF = 0.25;
const W_FIT = 0.15;

/** 最大参考时长（分钟），用于归一化 */
const MAX_DURATION_MIN = 1440; // 24 小时

// ---------- Cost / Duration Estimation (简化版，Task 8 接入真实数据) ----------

function estimateCost(mode: TransportMode, request: TripRequest): Money {
  // 简化估算：基于距离的粗略计算
  const distKm = haversineDistance(
    request.origin.coordinates.lat,
    request.origin.coordinates.lng,
    request.destination.coordinates.lat,
    request.destination.coordinates.lng,
  );

  const rates: Record<TransportMode, number> = {
    self_drive: 0.8,   // 元/公里（油费+过路费）
    rv: 1.5,           // 房车油耗更高
    taxi: 3.0,         // 打车
    public: 0.3,       // 公共交通
    flight: 1.2,       // 机票均摊
    train: 0.5,        // 高铁
  };

  return { amount: Math.round(distKm * (rates[mode] ?? 1.0)), currency: 'CNY' };
}

function estimateDuration(mode: TransportMode, request: TripRequest): number {
  const distKm = haversineDistance(
    request.origin.coordinates.lat,
    request.origin.coordinates.lng,
    request.destination.coordinates.lat,
    request.destination.coordinates.lng,
  );

  const speeds: Record<TransportMode, number> = {
    self_drive: 80,
    rv: 60,
    taxi: 70,
    public: 40,
    flight: 600,
    train: 250,
  };

  const speed = speeds[mode] ?? 60;
  // 加上候车/登机等固定时间
  const fixedMin: Record<TransportMode, number> = {
    self_drive: 0,
    rv: 0,
    taxi: 15,
    public: 30,
    flight: 120,
    train: 45,
  };

  return Math.round((distKm / speed) * 60 + (fixedMin[mode] ?? 0));
}

// ---------- Scoring ----------

function prefMatch(mode: TransportMode, preference: TransportMode[] | undefined): number {
  if (!preference || preference.length === 0) return 0.5;
  const idx = preference.indexOf(mode);
  if (idx === -1) return 0;
  // 排在前面的偏好得分更高
  return 1 - idx / preference.length;
}

function fitnessMatch(mode: TransportMode, fitness: string): number {
  // 低体能偏好省力方式
  if (fitness === 'low') {
    const scores: Record<TransportMode, number> = {
      taxi: 1.0, flight: 0.9, train: 0.8, self_drive: 0.6, rv: 0.5, public: 0.3,
    };
    return scores[mode] ?? 0.5;
  }
  if (fitness === 'high') {
    const scores: Record<TransportMode, number> = {
      self_drive: 1.0, rv: 0.9, public: 0.8, train: 0.7, flight: 0.6, taxi: 0.5,
    };
    return scores[mode] ?? 0.5;
  }
  return 0.6; // medium
}

function computeScore(
  mode: TransportMode,
  cost: Money,
  durationMin: number,
  request: TripRequest,
): number {
  const budgetCap = request.budget.totalCap.amount;
  const budgetScore = budgetCap > 0 ? Math.max(0, 1 - cost.amount / budgetCap) : 0;
  const timeScore = Math.max(0, 1 - durationMin / MAX_DURATION_MIN);
  const prefScore = prefMatch(mode, request.transportPreference);
  const fitScore = fitnessMatch(mode, request.fitness);

  return W_BUDGET * budgetScore + W_TIME * timeScore + W_PREF * prefScore + W_FIT * fitScore;
}

// ---------- Public API ----------

export async function recommendTransport(
  request: TripRequest,
  options: TransportMode[],
): Promise<TransportRecommendation> {
  const candidates: TransportOption[] = [];

  for (const mode of options) {
    const cost = estimateCost(mode, request);
    const duration = estimateDuration(mode, request);

    // 预算不足跳过（R1.5 回退逻辑外层处理）
    if (cost.amount > request.budget.totalCap.amount) {
      continue;
    }

    const score = computeScore(mode, cost, duration, request);
    candidates.push({ mode, estimatedCost: cost, estimatedDurationMin: duration, score });
  }

  // 所有方式都超预算 → 降级方案
  if (candidates.length === 0) {
    return degradedFallback(request, options);
  }

  // 按得分降序排列
  candidates.sort((a, b) => b.score - a.score);

  const best = candidates[0];
  const alternatives = candidates.slice(1, 3);

  return {
    mode: best.mode,
    reason: explainReason(best, alternatives, request),
    estimatedCost: best.estimatedCost,
    estimatedDurationMin: best.estimatedDurationMin,
    alternatives,
  };
}

// ---------- Helpers ----------

function degradedFallback(
  request: TripRequest,
  options: TransportMode[],
): TransportRecommendation {
  // 找最便宜的方式作为降级方案
  let cheapest: TransportOption | null = null;

  for (const mode of options) {
    const cost = estimateCost(mode, request);
    const duration = estimateDuration(mode, request);
    const score = computeScore(mode, cost, duration, request);
    const option: TransportOption = { mode, estimatedCost: cost, estimatedDurationMin: duration, score };

    if (!cheapest || cost.amount < cheapest.estimatedCost.amount) {
      cheapest = option;
    }
  }

  const fallback = cheapest ?? {
    mode: 'public' as TransportMode,
    estimatedCost: { amount: 0, currency: 'CNY' as const },
    estimatedDurationMin: 0,
    score: 0,
  };

  const gap = fallback.estimatedCost.amount - request.budget.totalCap.amount;

  return {
    mode: fallback.mode,
    reason: `当前预算不足，推荐最经济的方式。预算差额约 ¥${Math.max(0, gap)}`,
    estimatedCost: fallback.estimatedCost,
    estimatedDurationMin: fallback.estimatedDurationMin,
    alternatives: [],
  };
}

function explainReason(
  best: TransportOption,
  alternatives: TransportOption[],
  request: TripRequest,
): string {
  const modeNames: Record<TransportMode, string> = {
    self_drive: '自驾',
    rv: '房车',
    taxi: '打车',
    public: '公共交通',
    flight: '飞机',
    train: '高铁/火车',
  };

  const name = modeNames[best.mode] ?? best.mode;
  const parts: string[] = [`推荐${name}`];

  if (best.estimatedCost.amount <= request.budget.totalCap.amount * 0.5) {
    parts.push('费用在预算一半以内');
  }
  if (best.estimatedDurationMin <= 180) {
    parts.push('预计 3 小时内到达');
  }
  if (alternatives.length > 0) {
    const altNames = alternatives.map((a) => modeNames[a.mode] ?? a.mode).join('、');
    parts.push(`备选：${altNames}`);
  }

  return parts.join('，') + '。';
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
