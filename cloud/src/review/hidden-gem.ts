/**
 * 小众 POI 标记逻辑。
 *
 * sampleSize < 10 → isHiddenGem = true
 * sampleSize >= 10 → isHiddenGem = false
 *
 * Validates: Requirements 4.4
 */

export function isHiddenGem(sampleSize: number): boolean {
  return sampleSize < 10;
}

export function computeHiddenGemStatus(sampleSize: number): {
  isHiddenGem: boolean;
  label: string;
} {
  if (sampleSize === 0) {
    return { isHiddenGem: true, label: '暂无评价' };
  }
  if (sampleSize < 10) {
    return { isHiddenGem: true, label: '小众待验证' };
  }
  return { isHiddenGem: false, label: '' };
}
