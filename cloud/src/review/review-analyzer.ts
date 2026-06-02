/**
 * Review_Analyzer — 多源评价聚合与刷分识别。
 *
 * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5
 */

// ---------- Types ----------

export type ReviewSource = 'meituan' | 'dianping' | 'ctrip' | 'xiaohongshu' | 'qunar' | 'fliggy' | 'user_feedback';
export type TrustLevel = 'high' | 'normal' | 'low_trust';

export interface Review {
  id: string;
  source: ReviewSource;
  authorAnonId: string;
  rating: number;
  text: string;
  postedAt: string;
  trustLevel: TrustLevel;
  suspicionReasons?: string[];
}

export interface AggregatedReviewResult {
  poiId: string;
  sources: ReviewSource[];
  aggregatedRating: number;
  reviews: Review[];
  lowTrustCount: number;
  isHiddenGem: boolean;
}

export interface HiddenGemFeedback {
  userId: string;
  poiId: string;
  visitedAt: string;
  rating: number;
  text: string;
  photos?: string[];
}

// ---------- Constants ----------

/** 最少需要的评价来源数 */
const MIN_SOURCES = 3;

// ---------- Public API ----------

export class ReviewAnalyzer {
  /**
   * 聚合多源评价。
   * 少于 3 个来源时抛出 InsufficientSourcesError。
   */
  aggregate(poiId: string, reviews: Review[]): AggregatedReviewResult {
    const sources = [...new Set(reviews.map((r) => r.source))];

    if (sources.length < MIN_SOURCES) {
      throw new InsufficientSourcesError(poiId, sources.length);
    }

    // 刷分识别
    const flaggedReviews = this.detectSuspicious(reviews);
    const flaggedIds = new Set(flaggedReviews.map((r) => r.id));

    const processedReviews = reviews.map((r) =>
      flaggedIds.has(r.id)
        ? flaggedReviews.find((f) => f.id === r.id)!
        : r,
    );

    // 计算加权评分（低可信度评价权重减半）
    const totalWeight = processedReviews.reduce(
      (sum, r) => sum + (r.trustLevel === 'low_trust' ? 0.5 : 1),
      0,
    );
    const weightedSum = processedReviews.reduce(
      (sum, r) => sum + r.rating * (r.trustLevel === 'low_trust' ? 0.5 : 1),
      0,
    );
    const aggregatedRating = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 10) / 10 : 0;

    // 小众 POI 判断：样本量 < 10 → 小众待验证
    const isHiddenGem = reviews.length < 10;

    return {
      poiId,
      sources,
      aggregatedRating,
      reviews: processedReviews,
      lowTrustCount: flaggedReviews.length,
      isHiddenGem,
    };
  }

  /**
   * 刷分识别 — 任意 ≥2 个因子命中则标注 low_trust。
   */
  detectSuspicious(reviews: Review[]): Review[] {
    const flagged: Review[] = [];

    // 因子 1：时间戳聚集（1 小时内 ≥10 条满分）
    const timestampClusters = groupByTimeWindow(reviews, 60);
    const clusterFlagged = new Set<string>();
    for (const cluster of timestampClusters) {
      if (cluster.length >= 10 && averageRating(cluster) >= 4.8) {
        cluster.forEach((r) => clusterFlagged.add(r.id));
      }
    }

    // 因子 2：文本相似度（Jaccard ≥ 0.85 的对 > 3 组）
    const similarPairs = findSimilarPairs(reviews, 0.85);
    const similarFlagged = new Set<string>();
    if (similarPairs.length > 3) {
      similarPairs.forEach(([a, b]) => {
        similarFlagged.add(a.id);
        similarFlagged.add(b.id);
      });
    }

    // 逐条评价打因子
    for (const review of reviews) {
      const factors: string[] = [];

      if (clusterFlagged.has(review.id)) factors.push('timestamp_cluster');
      if (similarFlagged.has(review.id)) factors.push('text_similarity');

      // 因子 3：账号特征（30 天内只评论 1 家且满分）
      const authorReviews = reviews.filter((r) => r.authorAnonId === review.authorAnonId);
      if (authorReviews.length === 1 && review.rating === 5) {
        factors.push('account_suspicious');
      }

      // 因子 4：极端评分 + 短文本
      if ((review.rating === 5 || review.rating === 1) && review.text.length < 20) {
        factors.push('extreme_short');
      }

      // 因子 5：凌晨时段（2-5 点）
      const hour = new Date(review.postedAt).getHours();
      if (hour >= 2 && hour <= 5) {
        factors.push('odd_hour');
      }

      if (factors.length >= 2) {
        flagged.push({
          ...review,
          trustLevel: 'low_trust',
          suspicionReasons: factors,
        });
      }
    }

    return flagged;
  }

  /**
   * 按可疑程度排序（suspicionReasons 数量降序）。
   */
  rankBySuspicion(reviews: Review[]): Review[] {
    return [...reviews].sort(
      (a, b) => (b.suspicionReasons?.length ?? 0) - (a.suspicionReasons?.length ?? 0),
    );
  }

  /**
   * 提交用户对小众 POI 的反馈。
   */
  async submitUserFeedback(feedback: HiddenGemFeedback): Promise<void> {
    // TODO: 持久化到数据库，调整 POI 权重
    void feedback;
  }
}

// ---------- Errors ----------

export class InsufficientSourcesError extends Error {
  constructor(poiId: string, sourceCount: number) {
    super(`POI ${poiId} 只有 ${sourceCount} 个评价来源，需要至少 ${MIN_SOURCES} 个`);
    this.name = 'InsufficientSourcesError';
  }
}

// ---------- Helpers ----------

function groupByTimeWindow(reviews: Review[], windowMinutes: number): Review[][] {
  const sorted = [...reviews].sort(
    (a, b) => new Date(a.postedAt).getTime() - new Date(b.postedAt).getTime(),
  );

  const clusters: Review[][] = [];
  let current: Review[] = [];

  for (const review of sorted) {
    if (current.length === 0) {
      current.push(review);
    } else {
      const first = new Date(current[0].postedAt).getTime();
      const curr = new Date(review.postedAt).getTime();
      if (curr - first <= windowMinutes * 60 * 1000) {
        current.push(review);
      } else {
        if (current.length > 1) clusters.push(current);
        current = [review];
      }
    }
  }
  if (current.length > 1) clusters.push(current);

  return clusters;
}

function averageRating(reviews: Review[]): number {
  if (reviews.length === 0) return 0;
  return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
}

function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(a.toLowerCase().split(''));
  const setB = new Set(b.toLowerCase().split(''));
  const intersection = new Set([...setA].filter((c) => setB.has(c)));
  const union = new Set([...setA, ...setB]);
  return union.size === 0 ? 0 : intersection.size / union.size;
}

function findSimilarPairs(reviews: Review[], threshold: number): [Review, Review][] {
  const pairs: [Review, Review][] = [];
  for (let i = 0; i < reviews.length; i++) {
    for (let j = i + 1; j < reviews.length; j++) {
      if (jaccardSimilarity(reviews[i].text, reviews[j].text) >= threshold) {
        pairs.push([reviews[i], reviews[j]]);
      }
    }
  }
  return pairs;
}
