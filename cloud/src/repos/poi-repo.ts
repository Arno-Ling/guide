import type { Pool } from 'pg';

/**
 * POI Repository — 兴趣点数据访问层。
 * Validates: Requirements 4
 */

export interface PoiRow {
  id: string;
  name: string;
  type: string;
  location_name: string | null;
  location_lat: number | null;
  location_lng: number | null;
  official_description: string | null;
  historical_references: unknown;
  aggregated_rating: number;
  value_score: number | null;
  quality_score: number | null;
  is_hidden_gem: boolean;
  sample_size: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface CreatePoiInput {
  name: string;
  type: string;
  locationName?: string;
  locationLat?: number;
  locationLng?: number;
  officialDescription?: string;
  tags?: string[];
}

export class PoiRepo {
  constructor(private readonly pool: Pool) {}

  async findById(id: string): Promise<PoiRow | null> {
    const result = await this.pool.query<PoiRow>(
      'SELECT * FROM pois WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async searchByName(query: string, limit = 20): Promise<PoiRow[]> {
    const result = await this.pool.query<PoiRow>(
      'SELECT * FROM pois WHERE name ILIKE $1 ORDER BY aggregated_rating DESC LIMIT $2',
      [`%${query}%`, limit],
    );
    return result.rows;
  }

  async findNearby(lat: number, lng: number, radiusMeters: number, limit = 20): Promise<PoiRow[]> {
    // 简化的距离计算（适用于短距离）
    const degreeRadius = radiusMeters / 111320;
    const result = await this.pool.query<PoiRow>(
      `SELECT * FROM pois
       WHERE location_lat BETWEEN $1 - $3 AND $1 + $3
         AND location_lng BETWEEN $2 - $3 AND $2 + $3
       ORDER BY aggregated_rating DESC
       LIMIT $4`,
      [lat, lng, degreeRadius, limit],
    );
    return result.rows;
  }

  async create(input: CreatePoiInput): Promise<PoiRow> {
    const result = await this.pool.query<PoiRow>(
      `INSERT INTO pois (name, type, location_name, location_lat, location_lng, official_description, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        input.name,
        input.type,
        input.locationName ?? null,
        input.locationLat ?? null,
        input.locationLng ?? null,
        input.officialDescription ?? null,
        input.tags ?? [],
      ],
    );
    return result.rows[0];
  }

  async updateRating(id: string, rating: number, sampleSize: number): Promise<void> {
    await this.pool.query(
      'UPDATE pois SET aggregated_rating = $1, sample_size = $2, updated_at = NOW() WHERE id = $3',
      [rating, sampleSize, id],
    );
  }

  async markHiddenGem(id: string, isHiddenGem: boolean): Promise<void> {
    await this.pool.query(
      'UPDATE pois SET is_hidden_gem = $1, updated_at = NOW() WHERE id = $2',
      [isHiddenGem, id],
    );
  }
}
