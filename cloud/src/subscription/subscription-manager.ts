/**
 * Subscription_Manager — 三级订阅状态机。
 *
 * 状态：Free / Mid / Premium
 * 模式：subscription / pay_per_use
 *
 * Validates: Requirements 11.1, 11.4, 11.8
 */

export type SubscriptionTier = 'free' | 'mid' | 'premium';
export type BillingMode = 'subscription' | 'pay_per_use';

export interface SubscriptionState {
  userId: string;
  tier: SubscriptionTier;
  mode: BillingMode;
  cycleStart: string;
  cycleEnd: string;
  longTripsUsed: number;
  shortTripsUsed: number;
  longTripsQuota: number;
  shortTripsQuota: number;
  tokenPassThrough: boolean;
  autoRenew: boolean;
}

// 各档位配额
const TIER_QUOTAS: Record<SubscriptionTier, { long: number; short: number; tokenPassThrough: boolean }> = {
  free:    { long: 1,  short: 2,  tokenPassThrough: false },
  mid:     { long: 5,  short: 10, tokenPassThrough: true  },
  premium: { long: 20, short: 50, tokenPassThrough: true  },
};

export class SubscriptionManager {
  /**
   * 创建默认 Free 订阅。
   */
  createDefault(userId: string): SubscriptionState {
    const now = new Date();
    const cycleEnd = new Date(now);
    cycleEnd.setMonth(cycleEnd.getMonth() + 1);

    return {
      userId,
      tier: 'free',
      mode: 'subscription',
      cycleStart: now.toISOString(),
      cycleEnd: cycleEnd.toISOString(),
      longTripsUsed: 0,
      shortTripsUsed: 0,
      longTripsQuota: TIER_QUOTAS.free.long,
      shortTripsQuota: TIER_QUOTAS.free.short,
      tokenPassThrough: TIER_QUOTAS.free.tokenPassThrough,
      autoRenew: true,
    };
  }

  /**
   * 升级订阅档位。
   */
  upgradeTier(state: SubscriptionState, newTier: SubscriptionTier): SubscriptionState {
    const quotas = TIER_QUOTAS[newTier];
    return {
      ...state,
      tier: newTier,
      longTripsQuota: quotas.long,
      shortTripsQuota: quotas.short,
      tokenPassThrough: quotas.tokenPassThrough,
    };
  }

  /**
   * 切换计费模式。
   */
  switchMode(state: SubscriptionState, mode: BillingMode): SubscriptionState {
    return { ...state, mode };
  }

  /**
   * 检查是否可以发起新规划。
   */
  canPlan(state: SubscriptionState, tripScale: 'long' | 'short'): {
    allowed: boolean;
    reason?: string;
    upgradeOptions?: SubscriptionTier[];
  } {
    if (state.mode === 'pay_per_use') {
      return { allowed: true };
    }

    if (tripScale === 'long') {
      if (state.longTripsUsed >= state.longTripsQuota) {
        return {
          allowed: false,
          reason: `本月长途规划次数已用完（${state.longTripsUsed}/${state.longTripsQuota}）`,
          upgradeOptions: this.getUpgradeOptions(state.tier),
        };
      }
    } else {
      if (state.shortTripsUsed >= state.shortTripsQuota) {
        return {
          allowed: false,
          reason: `本月短途规划次数已用完（${state.shortTripsUsed}/${state.shortTripsQuota}）`,
          upgradeOptions: this.getUpgradeOptions(state.tier),
        };
      }
    }

    return { allowed: true };
  }

  /**
   * 消耗一次规划配额。
   */
  consumeQuota(state: SubscriptionState, tripScale: 'long' | 'short'): SubscriptionState {
    if (state.mode === 'pay_per_use') return state;

    return {
      ...state,
      longTripsUsed: tripScale === 'long' ? state.longTripsUsed + 1 : state.longTripsUsed,
      shortTripsUsed: tripScale === 'short' ? state.shortTripsUsed + 1 : state.shortTripsUsed,
    };
  }

  private getUpgradeOptions(current: SubscriptionTier): SubscriptionTier[] {
    const tiers: SubscriptionTier[] = ['free', 'mid', 'premium'];
    const idx = tiers.indexOf(current);
    return tiers.slice(idx + 1);
  }
}
