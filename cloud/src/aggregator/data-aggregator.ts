import type { OtaAdapter, MapAdapter, PoiSearchResult, ReviewResult, CostEstimate, DurationEstimate, Location } from './types.js';

/**
 * Data_Aggregator — 并行拉取聚合器。
 *
 * - Promise.allSettled + 单源超时 6s
 * - Redis 缓存（staleTime 5min）
 *
 * Validates: Requirements 4.1
 */

/** 单源超时 6 秒 */
const SOURCE_TIMEOUT_MS = 6_000;

/** 缓存有效期 5 分钟 */
const CACHE_TTL_SECONDS = 300;

export class DataAggregator {
  private otaAdapters: OtaAdapter[] = [];
  private mapAdapters: MapAdapter[] = [];
  private cache: CacheLike | null = null;

  constructor(options?: { cache?: CacheLike }) {
    this.cache = options?.cache ?? null;
  }

  registerOta(adapter: OtaAdapter): void {
    this.otaAdapters.push(adapter);
  }

  registerMap(adapter: MapAdapter): void {
    this.mapAdapters.push(adapter);
  }

  /**
   * 并行搜索 POI（所有已注册的 OTA + 地图适配器）。
   */
  async searchPOI(query: string, location: Location, radius: number): Promise<PoiSearchResult[]> {
    const cacheKey = `poi:${query}:${location.lat}:${location.lng}:${radius}`;
    const cached = await this.getCache<PoiSearchResult[]>(cacheKey);
    if (cached) return cached;

    const promises = [
      ...this.otaAdapters.map((a) => withTimeout(a.searchPOI(query, location, radius), SOURCE_TIMEOUT_MS)),
      ...this.mapAdapters.map((a) => withTimeout(a.searchPOI(query, location, radius), SOURCE_TIMEOUT_MS)),
    ];

    const results = await Promise.allSettled(promises);
    const allPois = results
      .filter((r): r is PromiseFulfilledResult<PoiSearchResult[]> => r.status === 'fulfilled')
      .flatMap((r) => r.value);

    // 去重（按名称 + 位置近似）
    const deduped = deduplicatePois(allPois);

    await this.setCache(cacheKey, deduped);
    return deduped;
  }

  /**
   * 并行拉取评价。
   */
  async searchReviews(poiId: string, limit = 50): Promise<ReviewResult[]> {
    const cacheKey = `reviews:${poiId}:${limit}`;
    const cached = await this.getCache<ReviewResult[]>(cacheKey);
    if (cached) return cached;

    const promises = this.otaAdapters.map((a) =>
      withTimeout(a.searchReviews(poiId, limit), SOURCE_TIMEOUT_MS),
    );

    const results = await Promise.allSettled(promises);
    const allReviews = results
      .filter((r): r is PromiseFulfilledResult<ReviewResult[]> => r.status === 'fulfilled')
      .flatMap((r) => r.value);

    await this.setCache(cacheKey, allReviews);
    return allReviews;
  }

  /**
   * 并行估价。
   */
  async estimateCost(origin: Location, destination: Location, mode: string): Promise<CostEstimate[]> {
    const promises = this.otaAdapters.map((a) =>
      withTimeout(a.estimateCost(origin, destination, mode), SOURCE_TIMEOUT_MS),
    );

    const results = await Promise.allSettled(promises);
    return results
      .filter((r): r is PromiseFulfilledResult<CostEstimate> => r.status === 'fulfilled')
      .map((r) => r.value);
  }

  /**
   * 并行估时。
   */
  async estimateDuration(origin: Location, destination: Location, mode: string): Promise<DurationEstimate[]> {
    const promises = this.otaAdapters.map((a) =>
      withTimeout(a.estimateDuration(origin, destination, mode), SOURCE_TIMEOUT_MS),
    );

    const results = await Promise.allSettled(promises);
    return results
      .filter((r): r is PromiseFulfilledResult<DurationEstimate> => r.status === 'fulfilled')
      .map((r) => r.value);
  }

  // ---------- Cache ----------

  private async getCache<T>(key: string): Promise<T | null> {
    if (!this.cache) return null;
    try {
      const raw = await this.cache.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private async setCache(key: string, value: unknown): Promise<void> {
    if (!this.cache) return;
    try {
      await this.cache.set(key, JSON.stringify(value), 'EX', CACHE_TTL_SECONDS);
    } catch {
      // 缓存写入失败不阻塞主流程
    }
  }
}

// ---------- Helpers ----------

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Source timeout after ${ms}ms`)), ms);
    promise
      .then((val) => { clearTimeout(timer); resolve(val); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}

function deduplicatePois(pois: PoiSearchResult[]): PoiSearchResult[] {
  const seen = new Map<string, PoiSearchResult>();

  for (const poi of pois) {
    const key = `${poi.name}:${Math.round(poi.location.lat * 1000)}:${Math.round(poi.location.lng * 1000)}`;
    if (!seen.has(key) || (poi.rating > (seen.get(key)?.rating ?? 0))) {
      seen.set(key, poi);
    }
  }

  return Array.from(seen.values());
}

// ---------- Cache Interface ----------

export interface CacheLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode: string, ttl: number): Promise<unknown>;
}
