import type { PoiSearchResult, Location } from './types.js';
import { DataAggregator } from './data-aggregator.js';

/**
 * POI 搜索与附近休憩点。
 *
 * findNearbyRest 半径硬编码 2000 米。
 * 筛选：sceneryGood / unique / minRating
 *
 * Validates: Requirements 6.2
 */

export interface RestFilter {
  minRating?: number;
  sceneryGood?: boolean;
  unique?: boolean;
}

/** 附近休憩点搜索半径：2000 米（硬编码） */
const NEARBY_REST_RADIUS_METERS = 2000;

export async function findNearbyRest(
  aggregator: DataAggregator,
  location: Location,
  filters: RestFilter = {},
): Promise<PoiSearchResult[]> {
  // 搜索咖啡店/休息点
  const pois = await aggregator.searchPOI('cafe', location, NEARBY_REST_RADIUS_METERS);

  // 应用筛选
  let filtered = pois;

  if (filters.minRating) {
    filtered = filtered.filter((p) => p.rating >= (filters.minRating ?? 0));
  }

  // 排序打分
  const scored = filtered.map((poi) => {
    let score = poi.rating * 0.5;

    if (filters.sceneryGood) {
      score += sceneryScore(poi.tags) * 0.3;
    }

    if (filters.unique) {
      score += uniqueScore(poi.tags) * 0.2;
    }

    return { poi, score };
  });

  // 按得分降序
  scored.sort((a, b) => b.score - a.score);

  // 返回前 10 个
  return scored.slice(0, 10).map((s) => s.poi);
}

function sceneryScore(tags: string[]): number {
  const sceneryTags = ['风景好', '景观', '露台', '花园', '湖景', '山景', 'view', 'terrace'];
  const matches = tags.filter((t) => sceneryTags.some((st) => t.includes(st)));
  return Math.min(1, matches.length * 0.5);
}

function uniqueScore(tags: string[]): number {
  const uniqueTags = ['特色', '独立', '手冲', '精品', '小众', 'specialty', 'indie'];
  const matches = tags.filter((t) => uniqueTags.some((ut) => t.includes(ut)));
  return Math.min(1, matches.length * 0.5);
}
