/**
 * Navigation_Service — 自驾路线规划与油量预估。
 *
 * 油量：(distanceKm / 100) * vehicle.fuelConsumption100kmL
 * 房车默认 15L/100km
 *
 * Validates: Requirements 3.1
 */

// ---------- Types ----------

export interface DrivePlan {
  origin: { lat: number; lng: number; name: string };
  destination: { lat: number; lng: number; name: string };
  distanceKm: number;
  durationMin: number;
  fuelEstimateLiters: number;
  fuelCostCny: number;
  tollCostCny: number;
  totalCostCny: number;
  waypoints: RouteWaypoint[];
}

export interface RouteWaypoint {
  lat: number;
  lng: number;
  name: string;
  type: 'start' | 'end' | 'via' | 'rest_stop' | 'gas_station';
}

export interface VehicleParams {
  /** 百公里油耗（升） */
  fuelConsumption100kmL: number;
  /** 油箱容量（升） */
  fuelTankLiters: number;
  /** 车辆类型 */
  kind: 'car' | 'rv';
}

// ---------- Constants ----------

/** 默认小车百公里油耗 */
const DEFAULT_CAR_FUEL = 8;
/** 默认房车百公里油耗 */
const DEFAULT_RV_FUEL = 15;
/** 油价（元/升，92号） */
const FUEL_PRICE_PER_LITER = 7.8;
/** 高速过路费（元/公里，估算） */
const TOLL_PER_KM = 0.5;

// ---------- Public API ----------

export function planDrive(
  origin: { lat: number; lng: number; name: string },
  destination: { lat: number; lng: number; name: string },
  vehicle?: Partial<VehicleParams>,
): DrivePlan {
  const distanceKm = haversineDistance(origin.lat, origin.lng, destination.lat, destination.lng);
  // 实际路程约为直线距离的 1.3 倍
  const roadDistanceKm = Math.round(distanceKm * 1.3);

  const fuelConsumption = vehicle?.fuelConsumption100kmL
    ?? (vehicle?.kind === 'rv' ? DEFAULT_RV_FUEL : DEFAULT_CAR_FUEL);

  const fuelEstimate = (roadDistanceKm / 100) * fuelConsumption;
  const fuelCost = fuelEstimate * FUEL_PRICE_PER_LITER;
  const tollCost = roadDistanceKm * TOLL_PER_KM;

  // 预估时间：高速平均 100km/h，城市段 40km/h（假设 80% 高速）
  const avgSpeed = 85;
  const durationMin = Math.round((roadDistanceKm / avgSpeed) * 60);

  return {
    origin,
    destination,
    distanceKm: roadDistanceKm,
    durationMin,
    fuelEstimateLiters: Math.round(fuelEstimate * 10) / 10,
    fuelCostCny: Math.round(fuelCost),
    tollCostCny: Math.round(tollCost),
    totalCostCny: Math.round(fuelCost + tollCost),
    waypoints: [
      { ...origin, type: 'start' },
      { ...destination, type: 'end' },
    ],
  };
}

// ---------- Helpers ----------

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
