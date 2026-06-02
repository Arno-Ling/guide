import type { Pool } from 'pg';

/**
 * Trip Repository — 行程数据访问层。
 * 使用 pg 原生驱动 + 参数化查询。
 * Validates: Requirements 1
 */

export interface TripRow {
  id: string;
  user_id: string;
  status: string;
  title: string;
  origin_name: string | null;
  origin_lat: number | null;
  origin_lng: number | null;
  destination_name: string | null;
  destination_lat: number | null;
  destination_lng: number | null;
  start_date: string | null;
  end_date: string | null;
  budget_total_amount: number | null;
  budget_currency: string;
  fitness_level: string;
  recommended_transport: string | null;
  recommendation_reason: string | null;
  total_estimated_cost: number | null;
  total_water_recommendation_ml: number;
  offline_sync_version: number;
  created_at: string;
  updated_at: string;
}

export interface CreateTripInput {
  userId: string;
  title: string;
  originName?: string;
  originLat?: number;
  originLng?: number;
  destinationName?: string;
  destinationLat?: number;
  destinationLng?: number;
  startDate?: string;
  endDate?: string;
  budgetTotalAmount?: number;
  budgetCurrency?: string;
  fitnessLevel?: string;
  transportPreference?: string[];
}

export class TripRepo {
  constructor(private readonly pool: Pool) {}

  async findById(id: string): Promise<TripRow | null> {
    const result = await this.pool.query<TripRow>(
      'SELECT * FROM trips WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async findByUserId(userId: string, limit = 20, offset = 0): Promise<TripRow[]> {
    const result = await this.pool.query<TripRow>(
      'SELECT * FROM trips WHERE user_id = $1 ORDER BY updated_at DESC LIMIT $2 OFFSET $3',
      [userId, limit, offset],
    );
    return result.rows;
  }

  async create(input: CreateTripInput): Promise<TripRow> {
    const result = await this.pool.query<TripRow>(
      `INSERT INTO trips (
        user_id, title, origin_name, origin_lat, origin_lng,
        destination_name, destination_lat, destination_lng,
        start_date, end_date, budget_total_amount, budget_currency,
        fitness_level, transport_preference
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *`,
      [
        input.userId,
        input.title,
        input.originName ?? null,
        input.originLat ?? null,
        input.originLng ?? null,
        input.destinationName ?? null,
        input.destinationLat ?? null,
        input.destinationLng ?? null,
        input.startDate ?? null,
        input.endDate ?? null,
        input.budgetTotalAmount ?? null,
        input.budgetCurrency ?? 'CNY',
        input.fitnessLevel ?? 'medium',
        input.transportPreference ?? [],
      ],
    );
    return result.rows[0];
  }

  async updateStatus(id: string, status: string): Promise<TripRow | null> {
    const result = await this.pool.query<TripRow>(
      'UPDATE trips SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id],
    );
    return result.rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM trips WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
