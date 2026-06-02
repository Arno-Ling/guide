/**
 * Data_Aggregator 类型定义 — 外部适配器接口。
 *
 * Validates: Requirements 4.1, 6.2, 3.4
 */

export interface Location {
  lat: number;
  lng: number;
}

export interface PoiSearchResult {
  id: string;
  name: string;
  type: string;
  location: Location;
  rating: number;
  priceLevel?: number;
  tags: string[];
  source: string;
}

export interface ReviewResult {
  id: string;
  poiId: string;
  source: string;
  authorAnonId: string;
  rating: number;
  text: string;
  postedAt: string;
}

export interface CostEstimate {
  mode: string;
  amount: number;
  currency: string;
  provider: string;
}

export interface DurationEstimate {
  mode: string;
  durationMin: number;
  provider: string;
}

export interface TransitPlan {
  segments: TransitSegment[];
  totalDurationMin: number;
  totalWalkingMeters: number;
  totalCost: number;
}

export interface TransitSegment {
  type: 'walk' | 'bus' | 'subway' | 'train';
  lineName?: string;
  fromStation?: string;
  toStation?: string;
  durationMin: number;
  distanceMeters: number;
}

// ---------- Adapter Interfaces ----------

export interface OtaAdapter {
  readonly name: string;
  searchPOI(query: string, location: Location, radius: number): Promise<PoiSearchResult[]>;
  searchReviews(poiId: string, limit?: number): Promise<ReviewResult[]>;
  estimateCost(origin: Location, destination: Location, mode: string): Promise<CostEstimate>;
  estimateDuration(origin: Location, destination: Location, mode: string): Promise<DurationEstimate>;
}

export interface MapAdapter {
  readonly name: string;
  searchPOI(query: string, location: Location, radius: number): Promise<PoiSearchResult[]>;
  planTransit(origin: Location, destination: Location): Promise<TransitPlan>;
  planDrive(origin: Location, destination: Location): Promise<{ distanceKm: number; durationMin: number }>;
}
