-- ============================================================
-- 0001_initial.sql — 智游伴侣 Cloud_Service 初始 Schema
-- 执行：psql -h localhost -U postgres -d Travel -f cloud/migrations/0001_initial.sql
-- Validates: Requirements 1, 4, 8, 11, 12
-- ============================================================

-- 启用 UUID 扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 用户相关
-- ============================================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(64) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(128),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  walking_stamina VARCHAR(16) NOT NULL DEFAULT 'medium',
  hiking_stamina VARCHAR(16) NOT NULL DEFAULT 'medium',
  dietary_restrictions TEXT[] DEFAULT '{}',
  preferred_cuisines TEXT[] DEFAULT '{}',
  preferred_attraction_types TEXT[] DEFAULT '{}',
  travel_pace VARCHAR(16) NOT NULL DEFAULT 'normal',
  music_genres TEXT[] DEFAULT '{}',
  photo_style VARCHAR(16),
  cross_device_sync_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  encryption_key_ref TEXT,
  local_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_sync_at TIMESTAMPTZ,
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(128) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  relation VARCHAR(64) NOT NULL,
  priority INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 行程相关
-- ============================================================

CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(32) NOT NULL DEFAULT 'draft',
  title VARCHAR(256) NOT NULL,
  origin_name VARCHAR(256),
  origin_lat DOUBLE PRECISION,
  origin_lng DOUBLE PRECISION,
  destination_name VARCHAR(256),
  destination_lat DOUBLE PRECISION,
  destination_lng DOUBLE PRECISION,
  start_date DATE,
  end_date DATE,
  budget_total_amount NUMERIC(12, 2),
  budget_currency VARCHAR(8) DEFAULT 'CNY',
  fitness_level VARCHAR(16) DEFAULT 'medium',
  transport_preference TEXT[] DEFAULT '{}',
  recommended_transport VARCHAR(32),
  recommendation_reason TEXT,
  total_estimated_cost NUMERIC(12, 2),
  total_water_recommendation_ml INTEGER DEFAULT 0,
  offline_sync_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trips_user_updated ON trips(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS waypoints (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  "order" INTEGER NOT NULL,
  type VARCHAR(32) NOT NULL,
  location_name VARCHAR(256),
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  poi_id UUID,
  arrival_time TIMESTAMPTZ,
  departure_time TIMESTAMPTZ,
  estimated_cost NUMERIC(12, 2),
  estimated_cost_currency VARCHAR(8) DEFAULT 'CNY',
  water_recommendation_ml INTEGER DEFAULT 500,
  intensity SMALLINT DEFAULT 3 CHECK (intensity BETWEEN 1 AND 5),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_waypoints_trip ON waypoints(trip_id, "order");

-- ============================================================
-- 预订相关
-- ============================================================

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  waypoint_id UUID REFERENCES waypoints(id) ON DELETE SET NULL,
  type VARCHAR(32) NOT NULL,
  provider VARCHAR(32) NOT NULL,
  product_id VARCHAR(256),
  params JSONB DEFAULT '{}',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  price NUMERIC(12, 2),
  price_currency VARCHAR(8) DEFAULT 'CNY',
  coupon_applied VARCHAR(128),
  deep_link TEXT,
  fallback_url TEXT,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  external_order_id VARCHAR(256),
  confirmation_code VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_trip_status ON bookings(trip_id, status);

-- ============================================================
-- POI 与评价
-- ============================================================

CREATE TABLE IF NOT EXISTS pois (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(256) NOT NULL,
  type VARCHAR(32) NOT NULL,
  location_name VARCHAR(256),
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  official_description TEXT,
  historical_references JSONB DEFAULT '[]',
  aggregated_rating NUMERIC(3, 2) DEFAULT 0,
  value_score NUMERIC(3, 2),
  quality_score NUMERIC(3, 2),
  is_hidden_gem BOOLEAN NOT NULL DEFAULT FALSE,
  sample_size INTEGER NOT NULL DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poi_id UUID NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
  source VARCHAR(32) NOT NULL,
  author_anon_id VARCHAR(128),
  rating NUMERIC(3, 2) NOT NULL,
  text TEXT,
  posted_at TIMESTAMPTZ NOT NULL,
  trust_level VARCHAR(16) NOT NULL DEFAULT 'normal',
  suspicion_reasons TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_poi_posted ON reviews(poi_id, posted_at DESC);

-- ============================================================
-- 订阅与计费
-- ============================================================

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tier VARCHAR(16) NOT NULL DEFAULT 'free',
  mode VARCHAR(16) NOT NULL DEFAULT 'subscription',
  cycle_start DATE,
  cycle_end DATE,
  long_trips_used INTEGER NOT NULL DEFAULT 0,
  short_trips_used INTEGER NOT NULL DEFAULT 0,
  long_trips_quota INTEGER NOT NULL DEFAULT 1,
  short_trips_quota INTEGER NOT NULL DEFAULT 2,
  token_pass_through BOOLEAN NOT NULL DEFAULT FALSE,
  auto_renew BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE TABLE IF NOT EXISTS billing_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trip_plan_id UUID REFERENCES trips(id) ON DELETE SET NULL,
  charge_type VARCHAR(32) NOT NULL,
  customization_score NUMERIC(5, 4) DEFAULT 0,
  token_cost_cny NUMERIC(12, 4) DEFAULT 0,
  platform_fee_cny NUMERIC(12, 4) DEFAULT 0,
  total_cny NUMERIC(12, 4) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending_confirmation',
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 合作与车辆
-- ============================================================

CREATE TABLE IF NOT EXISTS partner_vehicles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind VARCHAR(16) NOT NULL DEFAULT 'car',
  brand VARCHAR(64) NOT NULL,
  model VARCHAR(128) NOT NULL,
  plate_number VARCHAR(32) NOT NULL,
  dimensions JSONB,
  power_consumption_kwh NUMERIC(8, 2),
  fuel_tank_liters NUMERIC(8, 2),
  smart_drive_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  camping_preference VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS travel_permits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city VARCHAR(64) NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE NOT NULL,
  vehicle_id UUID NOT NULL REFERENCES partner_vehicles(id) ON DELETE CASCADE,
  status VARCHAR(16) NOT NULL DEFAULT 'applied',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 数据删除请求
-- ============================================================

CREATE TABLE IF NOT EXISTS deletion_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  receipt_code VARCHAR(64) NOT NULL UNIQUE
);

-- ============================================================
-- 完成
-- ============================================================
