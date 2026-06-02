// Source: design.md §3.2 POI 与评价

import type { Location } from './trip';

// Validates: Requirements 4.1, 4.2, 4.3, 4.4
export interface POI {
  id: string;
  name: string;
  type: 'attraction' | 'restaurant' | 'hotel' | 'cafe' | 'shop';
  location: Location;
  officialDescription?: string; // R4.3
  historicalReferences: ReferenceItem[]; // R4.3 正史/文献
  aggregatedRating: number; // 0..5
  valueScore?: number; // R9.1 性价比评分
  qualityScore?: number; // R9.1 质量评分
  reviews: Review[];
  isHiddenGem: boolean; // R4.4 小众待验证
  sampleSize: number;
  tags: string[];
}

export interface Review {
  id: string;
  source: ReviewSource; // R4.1 多来源
  authorAnonId: string;
  rating: number;
  text: string;
  postedAt: string;
  trustLevel: 'high' | 'normal' | 'low_trust'; // R4.2 刷分标注
  suspicionReasons?: string[];
}

export type ReviewSource =
  | 'meituan'
  | 'dianping'
  | 'ctrip'
  | 'xiaohongshu'
  | 'qunar'
  | 'fliggy'
  | 'user_feedback';

export interface ReferenceItem {
  title: string;
  source: string; // 《史记·秦始皇本纪》等
  url?: string;
  excerpt?: string;
}
