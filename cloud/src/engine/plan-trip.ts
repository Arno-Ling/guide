import type { TripRequest, UserContext, TripPlan, Waypoint } from './types.js';
import { recommendTransport } from './scoring.js';
import { adjustByFitness } from './fitness-adjuster.js';
import { computeWaterRecommendation } from './water-calculator.js';
import { reducePromptDecisions } from './learning-adapter.js';

/**
 * planTrip 主流程 — 完整行程规划。
 *
 * 并行执行：
 *   - DataAggregator 估价/估时（超时 10s）
 *   - KB 检索 POI 信息（超时 5s）
 *   - LLM 推理生成行程（超时 15s）
 *
 * 总超时预算：30s
 *
 * Validates: Requirements 1.1, 1.2, 15.A.2
 */

/** 总超时预算 30 秒 */
const PLAN_TIMEOUT_MS = 30_000;

export async function planTrip(request: TripRequest, context: UserContext): Promise<TripPlan> {
  const startTime = Date.now();

  // 1. 推荐交通方式
  const transportOptions = request.transportPreference ?? ['self_drive', 'public', 'flight', 'train'];
  const transport = await recommendTransport(request, transportOptions);

  // 2. 并行拉取数据（带超时）
  const [aggregatorResult, kbResult] = await Promise.allSettled([
    withTimeout(fetchAggregatorData(request), 10_000),
    withTimeout(fetchKnowledgeBase(request), 5_000),
  ]);

  const poiData = aggregatorResult.status === 'fulfilled' ? aggregatorResult.value : [];
  const kbData = kbResult.status === 'fulfilled' ? kbResult.value : [];

  // 3. 生成 waypoints（基于 POI 数据 + LLM 推理）
  const waypoints = await withTimeout(
    generateWaypoints(request, poiData, kbData, transport.mode),
    Math.max(1000, PLAN_TIMEOUT_MS - (Date.now() - startTime)),
  );

  // 4. 计算每个 waypoint 的携水量
  const waypointsWithWater = waypoints.map((wp) => ({
    ...wp,
    waterRecommendationMl: computeWaterRecommendation(wp, request.fitness),
  }));

  // 5. 计算总费用和总携水量
  const totalCost = waypointsWithWater.reduce(
    (sum, wp) => sum + wp.estimatedCost.amount,
    0,
  );
  const totalWater = waypointsWithWater.reduce(
    (sum, wp) => sum + wp.waterRecommendationMl,
    0,
  );

  // 6. 组装 TripPlan
  let plan: TripPlan = {
    id: crypto.randomUUID(),
    userId: context.userId,
    status: 'draft',
    title: `${request.origin.name} → ${request.destination.name}`,
    origin: request.origin,
    destination: request.destination,
    startDate: request.startDate,
    endDate: request.endDate,
    budget: request.budget,
    fitnessLevel: request.fitness,
    transportPreference: request.transportPreference ?? [],
    recommendedTransport: transport.mode,
    recommendationReason: transport.reason,
    waypoints: waypointsWithWater,
    totalEstimatedCost: { amount: totalCost, currency: 'CNY' },
    totalWaterRecommendationMl: totalWater,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    offlineSyncVersion: 1,
  };

  // 7. 应用体能调整
  plan = adjustByFitness(plan, request.fitness);

  // 8. 应用学习效应
  plan = reducePromptDecisions(plan, context.history);

  return plan;
}

// ---------- Data Fetching (stubs, Task 8 实现真实逻辑) ----------

interface PoiEstimate {
  name: string;
  type: string;
  lat: number;
  lng: number;
  estimatedCost: number;
  estimatedDurationMin: number;
  rating: number;
}

async function fetchAggregatorData(request: TripRequest): Promise<PoiEstimate[]> {
  // TODO: Task 8 接入 Data_Aggregator
  // 当前返回基于目的地的模拟数据
  return [
    {
      name: `${request.destination.name}景点A`,
      type: 'attraction',
      lat: request.destination.coordinates.lat + 0.01,
      lng: request.destination.coordinates.lng + 0.01,
      estimatedCost: 80,
      estimatedDurationMin: 120,
      rating: 4.5,
    },
    {
      name: `${request.destination.name}餐厅`,
      type: 'meal',
      lat: request.destination.coordinates.lat + 0.005,
      lng: request.destination.coordinates.lng - 0.005,
      estimatedCost: 120,
      estimatedDurationMin: 60,
      rating: 4.2,
    },
  ];
}

async function fetchKnowledgeBase(_request: TripRequest): Promise<string[]> {
  // TODO: Task 14 接入向量知识库
  return [];
}

async function generateWaypoints(
  request: TripRequest,
  pois: PoiEstimate[],
  _kbData: string[],
  _transportMode: string,
): Promise<Waypoint[]> {
  // TODO: 接入 LLM 生成更智能的行程安排
  // 当前基于 POI 数据生成基础 waypoints

  const waypoints: Waypoint[] = [];
  const startDate = new Date(request.startDate);

  // 出发 transit
  waypoints.push(createWaypoint({
    order: 0,
    type: 'transit',
    location: request.origin,
    date: startDate,
    durationMin: 0,
    cost: 0,
    intensity: 1,
  }));

  // POI waypoints
  let currentTime = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // 出发后 2 小时
  for (let i = 0; i < pois.length; i++) {
    const poi = pois[i];
    const arrival = new Date(currentTime);
    const departure = new Date(arrival.getTime() + poi.estimatedDurationMin * 60 * 1000);

    waypoints.push(createWaypoint({
      order: i + 1,
      type: poi.type as Waypoint['type'],
      location: {
        id: crypto.randomUUID(),
        name: poi.name,
        coordinates: { lat: poi.lat, lng: poi.lng },
      },
      date: arrival,
      departureDate: departure,
      durationMin: poi.estimatedDurationMin,
      cost: poi.estimatedCost,
      intensity: Math.min(5, Math.max(1, Math.round(poi.estimatedDurationMin / 40))) as 1 | 2 | 3 | 4 | 5,
    }));

    currentTime = new Date(departure.getTime() + 30 * 60 * 1000); // 30 分钟间隔
  }

  // 返程 transit
  waypoints.push(createWaypoint({
    order: waypoints.length,
    type: 'transit',
    location: request.origin,
    date: currentTime,
    durationMin: 0,
    cost: 0,
    intensity: 1,
  }));

  return waypoints;
}

// ---------- Helpers ----------

function createWaypoint(params: {
  order: number;
  type: Waypoint['type'];
  location: Waypoint['location'];
  date: Date;
  departureDate?: Date;
  durationMin: number;
  cost: number;
  intensity: 1 | 2 | 3 | 4 | 5;
}): Waypoint {
  const arrival = params.date.toISOString();
  const departure = params.departureDate
    ? params.departureDate.toISOString()
    : new Date(params.date.getTime() + params.durationMin * 60 * 1000).toISOString();

  return {
    id: crypto.randomUUID(),
    tripId: '',
    order: params.order,
    type: params.type,
    location: params.location,
    arrivalTime: arrival,
    departureTime: departure,
    estimatedCost: { amount: params.cost, currency: 'CNY' },
    waterRecommendationMl: 0, // 后续由 computeWaterRecommendation 填充
    intensity: params.intensity,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    promise
      .then((val) => { clearTimeout(timer); resolve(val); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}
