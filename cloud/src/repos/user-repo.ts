import type { Pool } from 'pg';

/**
 * User Repository — 用户数据访问层。
 * Validates: Requirements 8
 */

export interface UserRow {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferenceRow {
  id: string;
  user_id: string;
  walking_stamina: string;
  hiking_stamina: string;
  dietary_restrictions: string[];
  preferred_cuisines: string[];
  preferred_attraction_types: string[];
  travel_pace: string;
  music_genres: string[];
  photo_style: string | null;
  cross_device_sync_enabled: boolean;
  encryption_key_ref: string | null;
  local_updated_at: string;
  last_sync_at: string | null;
}

export interface CreateUserInput {
  username: string;
  email: string;
  passwordHash: string;
  displayName?: string;
}

export class UserRepo {
  constructor(private readonly pool: Pool) {}

  async findById(id: string): Promise<UserRow | null> {
    const result = await this.pool.query<UserRow>(
      'SELECT * FROM users WHERE id = $1',
      [id],
    );
    return result.rows[0] ?? null;
  }

  async findByUsername(username: string): Promise<UserRow | null> {
    const result = await this.pool.query<UserRow>(
      'SELECT * FROM users WHERE username = $1 OR email = $1',
      [username],
    );
    return result.rows[0] ?? null;
  }

  async create(input: CreateUserInput): Promise<UserRow> {
    const result = await this.pool.query<UserRow>(
      `INSERT INTO users (username, email, password_hash, display_name)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [input.username, input.email, input.passwordHash, input.displayName ?? null],
    );
    return result.rows[0];
  }

  async getPreferences(userId: string): Promise<UserPreferenceRow | null> {
    const result = await this.pool.query<UserPreferenceRow>(
      'SELECT * FROM user_preferences WHERE user_id = $1',
      [userId],
    );
    return result.rows[0] ?? null;
  }

  async upsertPreferences(userId: string, prefs: Partial<UserPreferenceRow>): Promise<UserPreferenceRow> {
    const result = await this.pool.query<UserPreferenceRow>(
      `INSERT INTO user_preferences (user_id, walking_stamina, hiking_stamina, travel_pace)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE SET
         walking_stamina = COALESCE($2, user_preferences.walking_stamina),
         hiking_stamina = COALESCE($3, user_preferences.hiking_stamina),
         travel_pace = COALESCE($4, user_preferences.travel_pace),
         local_updated_at = NOW()
       RETURNING *`,
      [
        userId,
        prefs.walking_stamina ?? 'medium',
        prefs.hiking_stamina ?? 'medium',
        prefs.travel_pace ?? 'normal',
      ],
    );
    return result.rows[0];
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.pool.query('DELETE FROM users WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
