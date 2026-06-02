/**
 * Dynamic_Replanner — 10 秒并行重规划。
 *
 * 并行：flights(6s) + trains(6s) + driving(4s) + affectedBookings(3s)
 * 硬截止 10s，超时返回部分方案
 *
 * Validates: Requirements 6.1, 6.4, 6.5
 */

// ---------- Types ----------

export interface ReplanTriggerEvent {
  type: 'traffic' | 'weather' | 'fatigue' | 'user_request';
  tripId: string;
  severity: 'low' | 'medium' | 'high';
  payload: Record<string, unknown>;
}

export interface ReplanOption {
  mode: string;
  estimatedCost: number;
  estimatedDurationMin: number;
  provider?: string;
  departureTime?: string;
}

export interface ReplanResult {
  tripId: string;
  options: ReplanOption[];
  affectedBookingIds: string[];
  estimatedLossAmount: number;
  estimatedLossCurrency: string;
  generatedAtMs: number;
  isPartial: boolean;
}

// ---------- Constants ----------

const REPLAN_TIMEOUT_MS = 10_000;

// ---------- Public API ----------

export class DynamicReplanner {
  /**
   * 提前返回重规划 — 10 秒内生成方案。
   */
  async replanEarlyReturn(
    tripId: string,
    origin: { lat: number; lng: number; name: string },
    destination: { lat: number; lng: number; name: string },
    reason: string,
  ): Promise<ReplanResult> {
    const startTime = Date.now();
    void reason;

    // 并行拉取各交通方式（带各自超时）
    const [flightResult, trainResult, driveResult, bookingsResult] = await Promise.allSettled([
      withTimeout(searchFlights(origin, destination), 6_000),
      withTimeout(searchTrains(origin, destination), 6_000),
      withTimeout(searchDriving(origin, destination), 4_000),
      withTimeout(findAffectedBookings(tripId), 3_000),
    ]);

    const options: ReplanOption[] = [];
    let isPartial = false;

    if (flightResult.status === 'fulfilled') {
      options.push(...flightResult.value);
    } else {
      isPartial = true;
    }

    if (trainResult.status === 'fulfilled') {
      options.push(...trainResult.value);
    } else {
      isPartial = true;
    }

    if (driveResult.status === 'fulfilled') {
      options.push(...driveResult.value);
    } else {
      isPartial = true;
    }

    const affectedBookingIds =
      bookingsResult.status === 'fulfilled' ? bookingsResult.value : [];

    // 按费用排序，选最优方案
    options.sort((a, b) => a.estimatedCost - b.estimatedCost);

    // 计算损失金额
    const estimatedLoss = estimateLoss(affectedBookingIds);

    const generatedAtMs = Date.now() - startTime;

    // 确保在 10 秒内返回
    if (generatedAtMs > REPLAN_TIMEOUT_MS) {
      isPartial = true;
    }

    return {
      tripId,
      options: options.slice(0, 5), // 最多返回 5 个方案
      affectedBookingIds,
      estimatedLossAmount: estimatedLoss,
      estimatedLossCurrency: 'CNY',
      generatedAtMs,
      isPartial,
    };
  }
}

// ---------- Loss Estimator ----------

/**
 * 损失金额计算。
 *
 * refundPenaltyRate:
 *   non_refundable = 1.0
 *   48h_before = 0.3
 *   24h_before = 0.5
 *   within_24h = 0.8
 *
 * Validates: Requirements 6.5
 */
export function estimateLoss(bookingIds: string[]): number {
  // TODO: 从 BookingRepo 查询真实价格和退款政策
  // 当前返回模拟值
  void bookingIds;
  return 0;
}

export function computeRefundPenalty(
  price: number,
  policy: 'non_refundable' | '48h_before' | '24h_before' | 'within_24h',
): number {
  const rates = {
    non_refundable: 1.0,
    '48h_before': 0.3,
    '24h_before': 0.5,
    within_24h: 0.8,
  };
  return price * rates[policy];
}

// ---------- Stubs (Task 8 接入真实数据) ----------

async function searchFlights(
  _origin: { lat: number; lng: number; name: string },
  _dest: { lat: number; lng: number; name: string },
): Promise<ReplanOption[]> {
  return [{ mode: 'flight', estimatedCost: 800, estimatedDurationMin: 90 }];
}

async function searchTrains(
  _origin: { lat: number; lng: number; name: string },
  _dest: { lat: number; lng: number; name: string },
): Promise<ReplanOption[]> {
  return [{ mode: 'train', estimatedCost: 300, estimatedDurationMin: 180 }];
}

async function searchDriving(
  _origin: { lat: number; lng: number; name: string },
  _dest: { lat: number; lng: number; name: string },
): Promise<ReplanOption[]> {
  return [{ mode: 'self_drive', estimatedCost: 200, estimatedDurationMin: 240 }];
}

async function findAffectedBookings(_tripId: string): Promise<string[]> {
  return [];
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    promise
      .then((val) => { clearTimeout(timer); resolve(val); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}
