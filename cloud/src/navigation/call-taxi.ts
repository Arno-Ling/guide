/**
 * 叫车回酒店 — 生成滴滴/高德打车深度链接。
 *
 * 终点为当前行程酒店地址。
 *
 * Validates: Requirements 3.5
 */

// ---------- Types ----------

export interface TaxiRequest {
  /** 当前位置 */
  origin: { lat: number; lng: number; name: string };
  /** 目的地（酒店） */
  destination: { lat: number; lng: number; name: string };
}

export interface TaxiDeepLinks {
  /** 滴滴出行深度链接 */
  didi: string;
  /** 高德打车深度链接 */
  amapTaxi: string;
  /** H5 回退（高德打车网页版） */
  fallbackUrl: string;
}

// ---------- Public API ----------

/**
 * 生成叫车深度链接。
 */
export function generateTaxiLinks(request: TaxiRequest): TaxiDeepLinks {
  const { origin, destination } = request;

  // 滴滴出行
  const didi = [
    'didapeng://order?',
    `flat=${origin.lat}&flng=${origin.lng}&fname=${encodeURIComponent(origin.name)}`,
    `&tlat=${destination.lat}&tlng=${destination.lng}&tname=${encodeURIComponent(destination.name)}`,
  ].join('');

  // 高德打车
  const amapTaxi = [
    'amapuri://route/plan?',
    `slat=${origin.lat}&slon=${origin.lng}&sname=${encodeURIComponent(origin.name)}`,
    `&dlat=${destination.lat}&dlon=${destination.lng}&dname=${encodeURIComponent(destination.name)}`,
    '&t=0&rideType=1', // rideType=1 表示打车
  ].join('');

  // H5 回退
  const fallbackUrl = [
    'https://uri.amap.com/navigation?',
    `from=${origin.lng},${origin.lat},${encodeURIComponent(origin.name)}`,
    `&to=${destination.lng},${destination.lat},${encodeURIComponent(destination.name)}`,
    '&mode=car&callnative=1',
  ].join('');

  return { didi, amapTaxi, fallbackUrl };
}
