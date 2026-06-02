import type { Pool } from 'pg';

/**
 * Subscription Repository — 订阅与计费数据访问层。
 * Validates: Requirements 11
 */

export interface SubscriptionRow {
  id: string;
  user_id: string;
  tier: string;
  mode: string;
  cycle_start: string | null;
  cycle_end: string | null;
  long_trips_used: number;
  short_trips_used: number;
  long_trips_quota: number;
  short_trips_quota: number;
  token_pass_through: boolean;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
}

export interface BillingRecordRow {
  id: string;
  user_id: string;
  trip_plan_id: string | null;
  charge_type: string;
  customization_score: number;
  token_cost_cny: number;
  platform_fee_cny: number;
  total_cny: number;
  status: string;
  confirmed_at: string | null;
  created_at: string;
}

export class SubscriptionRepo {
  constructor(private readonly pool: Pool) {}

  async findByUserId(userId: string): Promise<SubscriptionRow | null> {
    const result = await this.pool.query<SubscriptionRow>(
      'SELECT * FROM subscriptions WHERE user_id = $1',
      [userId],
    );
    return result.rows[0] ?? null;
  }

  async createOrUpdate(userId: string, tier: string, mode: string): Promise<SubscriptionRow> {
    const result = await this.pool.query<SubscriptionRow>(
      `INSERT INTO subscriptions (user_id, tier, mode)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE SET tier = $2, mode = $3, updated_at = NOW()
       RETURNING *`,
      [userId, tier, mode],
    );
    return result.rows[0];
  }

  async incrementUsage(userId: string, tripScale: 'long' | 'short'): Promise<void> {
    const column = tripScale === 'long' ? 'long_trips_used' : 'short_trips_used';
    await this.pool.query(
      `UPDATE subscriptions SET ${column} = ${column} + 1, updated_at = NOW() WHERE user_id = $1`,
      [userId],
    );
  }

  async createBillingRecord(input: {
    userId: string;
    tripPlanId?: string;
    chargeType: string;
    customizationScore?: number;
    tokenCostCny?: number;
    platformFeeCny?: number;
    totalCny: number;
  }): Promise<BillingRecordRow> {
    const result = await this.pool.query<BillingRecordRow>(
      `INSERT INTO billing_records (
        user_id, trip_plan_id, charge_type, customization_score,
        token_cost_cny, platform_fee_cny, total_cny
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        input.userId,
        input.tripPlanId ?? null,
        input.chargeType,
        input.customizationScore ?? 0,
        input.tokenCostCny ?? 0,
        input.platformFeeCny ?? 0,
        input.totalCny,
      ],
    );
    return result.rows[0];
  }

  async confirmBilling(id: string): Promise<BillingRecordRow | null> {
    const result = await this.pool.query<BillingRecordRow>(
      `UPDATE billing_records SET status = 'charged', confirmed_at = NOW() WHERE id = $1 RETURNING *`,
      [id],
    );
    return result.rows[0] ?? null;
  }

  async cancelBilling(id: string): Promise<BillingRecordRow | null> {
    const result = await this.pool.query<BillingRecordRow>(
      `UPDATE billing_records SET status = 'cancelled' WHERE id = $1 RETURNING *`,
      [id],
    );
    return result.rows[0] ?? null;
  }
}
