/**
 * 无强制消费后处理过滤。
 *
 * 关键字黑名单命中则重生成（此处直接删除相关句子）。
 *
 * Validates: Requirements 5.5
 */

const PROMOTION_KEYWORDS = [
  '快去买', '限时优惠', '立即下单', '推荐购买',
  '特价', '折扣', '优惠券', '抢购', '秒杀',
  '点击购买', '马上抢', '下单', '购买链接',
];

/**
 * 过滤掉包含强制消费引导的句子。
 */
export function contentFilter(text: string): string {
  const sentences = text.split(/[。！？\n]/);

  const filtered = sentences.filter((sentence) => {
    const lower = sentence.toLowerCase();
    return !PROMOTION_KEYWORDS.some((kw) => lower.includes(kw));
  });

  return filtered.join('。').trim();
}

/**
 * 检查文本是否包含强制消费内容。
 */
export function hasPromotionContent(text: string): boolean {
  const lower = text.toLowerCase();
  return PROMOTION_KEYWORDS.some((kw) => lower.includes(kw));
}
