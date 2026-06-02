import type { Pool } from 'pg';

/**
 * Booking Repository — 预订数据访问层。
 * Validates: Requirements 2
 */

export interface BookingRow {
  id: string;
  trip_id: string;
  waypoint_id: string | null;
  type: string;
  provider: string;
  product_id: string | null;
  params: Record<string, unknown>;
  status: string;
  price: number | null;
  price_currency: string;
  coupon_applied: string | null;
  deep_link: string | null;
  fallback_url: string | null;
  attempt_count: number;
  external_order_id: string | null;
  confirmation_code: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateBookingInput {
  tripId: string;
  waypointId?: string;
  type: string;
  provider: string;
  productId?: string;
  params?: Record<string, unknown>;
  price?: number;
  priceCurrency?: string;
  deepLink?: string;
  fallbackUrl?: string;
}

export class BookingRepo {
  constructor(private readonly pool: Pool) {}

  async findById(id: string): Promise<BookingRow | null> {
    const result = await this.pool.query<BookingRow>(
      'SELECT * FROM bookings WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async findByTripId(tripId: string): Promise<BookingRow[]> {
    const result = await this.pool.query<BookingRow>(
      'SELECT * FROM bookings WHERE trip_id = $1 ORDER BY created_at DESC',
      [tripId],
    );
    return result.rows;
  }

  async findAffectedByTrip(tripId: string): Promise<BookingRow[]> {
    const result = await this.pool.query<BookingRow>(
      `SELECT * FROM bookings WHERE trip_id = $1 AND status IN ('pending', 'redirected', 'confirmed')`,
      [tripId],
    );
    return result.rows;
  }

  async create(input: CreateBookingInput): Promise<BookingRow> {
    const result = await this.pool.query<BookingRow>(
      `INSERT INTO bookings (
        trip_id, waypoint_id, type, provider, product_id,
        params, price, price_currency, deep_link, fallback_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        input.tripId,
        input.waypointId ?? null,
        input.type,
        input.provider,
        input.productId ?? null,
        JSON.stringify(input.params ?? {}),
        input.price ?? null,
        input.priceCurrency ?? 'CNY',
        input.deepLink ?? null,
        input.fallbackUrl ?? null,
      ],
    );
    return result.rows[0];
  }

  async updateStatus(id: string, status: string): Promise<BookingRow | null> {
    const result = await this.pool.query<BookingRow>(
      'UPDATE bookings SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id],
    );
    return result.rows[0] ?? null;
  }

  async incrementAttemptCount(id: string): Promise<void> {
    await this.pool.query(
      'UPDATE bookings SET attempt_count = attempt_count + 1, updated_at = NOW() WHERE id = $1',
      [id],
    );
  }

  async confirmBooking(id: string, externalOrderId: string, confirmationCode?: string): Promise<BookingRow | null> {
    const result = await this.pool.query<BookingRow>(
      `UPDATE bookings SET
        status = 'confirmed',
        external_order_id = $1,
        confirmation_code = $2,
        updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [externalOrderId, confirmationCode ?? null, id],
    );
    return result.rows[0] ?? null;
  }
}
