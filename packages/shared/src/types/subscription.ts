// Source: design.md §3.5 订阅与计费；CostEstimate 来自 design.md §4.6 接口定义

// Validates: Requirements 11
export interface SubscriptionTier {
  userId: string;
  tier: 'free' | 'mid' | 'premium';
  mode: 'subscription' | 'pay_per_use'; // R11.B
  cycleStart: string;
  cycleEnd: string;
  longTripsUsed: number;
  shortTripsUsed: number;
  longTripsQuota: number; // R11.A.2
  shortTripsQuota: number;
  tokenPassThrough: boolean; // R11.A.7
  autoRenew: boolean;
}

export interface BillingRecord {
  id: string;
  userId: string;
  tripPlanId?: string;
  chargeType: 'subscription' | 'pay_per_use' | 'token_cost';
  customizationScore: number; // R11.B.11 定制程度
  tokenCostCny: number; // R11.A.7 透传
  platformFeeCny: number;
  totalCny: number;
  status: 'pending_confirmation' | 'charged' | 'refunded' | 'cancelled';
  confirmedAt?: string;
  createdAt: string;
}

// From design.md §4.6 Subscription_Manager 接口定义
export interface CostEstimate {
  id: string;
  customizationScore: number;
  tokenCostCny: number;
  platformFeeCny: number;
  totalCny: number;
  breakdown: Array<{ item: string; amountCny: number }>;
  expiresAt: string;
}
