import type { Location, TransitPlan, TransitSegment } from './types.js';

/**
 * 公交查询归一化 — 调用高德公交规划 API。
 *
 * 调用高德 /v3/direction/transit/integrated，返回 TransitPlan。
 * 当前为模拟实现，Task 8.1 适配器接入后替换为真实 API 调用。
 *
 * Validates: Requirements 3.4
 */

/** 高德 API Key（从环境变量读取） */
const AMAP_KEY = process.env.AMAP_API_KEY || '';

export async function queryTransit(origin: Location, destination: Location): Promise<TransitPlan> {
  if (AMAP_KEY) {
    return queryAmapTransit(origin, destination);
  }

  // 无 API Key 时返回模拟数据
  return mockTransitPlan(origin, destination);
}

async function queryAmapTransit(origin: Location, destination: Location): Promise<TransitPlan> {
  const url = new URL('https://restapi.amap.com/v3/direction/transit/integrated');
  url.searchParams.set('key', AMAP_KEY);
  url.searchParams.set('origin', `${origin.lng},${origin.lat}`);
  url.searchParams.set('destination', `${destination.lng},${destination.lat}`);
  url.searchParams.set('city', '全国');
  url.searchParams.set('strategy', '0'); // 最快捷

  try {
    const response = await fetch(url.toString());
    const data = await response.json() as AmapTransitResponse;

    if (data.status !== '1' || !data.route?.transits?.length) {
      return mockTransitPlan(origin, destination);
    }

    // 取第一条方案
    const transit = data.route.transits[0];
    return normalizeAmapTransit(transit);
  } catch {
    return mockTransitPlan(origin, destination);
  }
}

function normalizeAmapTransit(transit: AmapTransit): TransitPlan {
  const segments: TransitSegment[] = [];
  let totalWalking = 0;

  for (const segment of transit.segments ?? []) {
    // 步行段
    if (segment.walking?.distance) {
      const walkDist = Number(segment.walking.distance);
      totalWalking += walkDist;
      segments.push({
        type: 'walk',
        durationMin: Math.round(walkDist / 80), // 约 80m/min
        distanceMeters: walkDist,
      });
    }

    // 公交/地铁段
    if (segment.bus?.buslines?.length) {
      const line = segment.bus.buslines[0];
      segments.push({
        type: line.type === '地铁线路' ? 'subway' : 'bus',
        lineName: line.name,
        fromStation: line.departure_stop?.name,
        toStation: line.arrival_stop?.name,
        durationMin: Math.round(Number(line.duration ?? 0) / 60),
        distanceMeters: Number(line.distance ?? 0),
      });
    }
  }

  return {
    segments,
    totalDurationMin: Math.round(Number(transit.duration ?? 0) / 60),
    totalWalkingMeters: totalWalking,
    totalCost: Number(transit.cost ?? 0),
  };
}

function mockTransitPlan(origin: Location, destination: Location): TransitPlan {
  // 基于直线距离的粗略估算
  const distKm = haversine(origin.lat, origin.lng, destination.lat, destination.lng);
  const durationMin = Math.round(distKm * 2.5); // 公交约 24km/h

  return {
    segments: [
      { type: 'walk', durationMin: 5, distanceMeters: 400 },
      { type: 'subway', lineName: '模拟线路', durationMin: durationMin - 10, distanceMeters: Math.round(distKm * 900) },
      { type: 'walk', durationMin: 5, distanceMeters: 300 },
    ],
    totalDurationMin: durationMin,
    totalWalkingMeters: 700,
    totalCost: Math.round(distKm * 0.3),
  };
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ---------- Amap Response Types ----------

interface AmapTransitResponse {
  status: string;
  route?: {
    transits?: AmapTransit[];
  };
}

interface AmapTransit {
  duration?: string;
  cost?: string;
  segments?: AmapSegment[];
}

interface AmapSegment {
  walking?: { distance?: string };
  bus?: {
    buslines?: Array<{
      name?: string;
      type?: string;
      duration?: string;
      distance?: string;
      departure_stop?: { name?: string };
      arrival_stop?: { name?: string };
    }>;
  };
}
