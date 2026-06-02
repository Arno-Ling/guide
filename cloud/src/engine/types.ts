/**
 * Decision_Engine 类型定义 — 行程决策引擎接口与上下文。
 *
 * Validates: Requirements 1.1, 1.3, 11.C.13
 */

// ---------- Core Types (re-export from shared where applicable) ----------

export interface Location {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  address?: string;
  city?: string;
  province?: string;
}

export interface Money {
  amount: number;
  currency: 'CNY' | 'USD';
}

export interface Budget {
  totalCap: Money;
  transportCap?: Money;
  lodgingCap?: Money;
  attractionCap?: Money;
  mealCap?: Money;
}

export type FitnessLevel = 'low' | 'medium' | 'high';
export type TransportMode = 'self_drive' | 'rv' | 'taxi' | 'public' | 'flight' | 'train';
export type TripScale = 'long' | 'short';

// ---------- Request / Context ----------

export interface TripRequest {
  origin: Location;
  destination: Location;
  startDate: string;
  endDate: string;
  budget: Budget;
  fitness: FitnessLevel;
  transportPreference?: TransportMode[];
  vehicleId?: string;
  tripScale: TripScale;
}

export interface UserContext {
  userId: string;
  preferences: UserPreferenceSummary;
  history: UserHistory;
  subscriptionTier: 'free' | 'mid' | 'premium';
}

export interface UserPreferenceSummary {
  walkingStamina: FitnessLevel;
  hikingStamina: FitnessLevel;
  travelPace: 'slow' | 'normal' | 'fast';
  preferredCuisines: string[];
  preferredAttractionTypes: string[];
}

export interface UserHistory {
  /** 过去规划中被用户直接确认未修改的字段 */
  autoDefaultFields: string[];
  /** 过去规划中被用户频繁修改的字段 */
  manualOverrideFields: string[];
  /** 历史选择记录（用于学习效应） */
  pastChoices: PastChoice[];
}

export interface PastChoice {
  field: string;
  value: unknown;
  confirmedAt: string;
}

// ---------- Output Types ----------

export interface TransportRecommendation {
  mode: TransportMode;
  reason: string;
  estimatedCost: Money;
  estimatedDurationMin: number;
  alternatives: TransportOption[];
}

export interface TransportOption {
  mode: TransportMode;
  estimatedCost: Money;
  estimatedDurationMin: number;
  score: number;
}

export interface Waypoint {
  id: string;
  tripId: string;
  order: number;
  type: 'transit' | 'lodging' | 'attraction' | 'meal' | 'rest';
  location: Location;
  poiId?: string;
  arrivalTime: string;
  departureTime: string;
  estimatedCost: Money;
  waterRecommendationMl: number;
  intensity: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface TripPlan {
  id: string;
  userId: string;
  status: 'draft' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  title: string;
  origin: Location;
  destination: Location;
  startDate: string;
  endDate: string;
  budget: Budget;
  fitnessLevel: FitnessLevel;
  transportPreference: TransportMode[];
  recommendedTransport: TransportMode;
  recommendationReason: string;
  waypoints: Waypoint[];
  totalEstimatedCost: Money;
  totalWaterRecommendationMl: number;
  createdAt: string;
  updatedAt: string;
  offlineSyncVersion: number;
}

// ---------- Engine Interface ----------

export interface DecisionEngine {
  planTrip(request: TripRequest, context: UserContext): Promise<TripPlan>;
  recommendTransport(request: TripRequest, options: TransportMode[]): Promise<TransportRecommendation>;
  adjustByFitness(plan: TripPlan, fitness: FitnessLevel): TripPlan;
  computeWaterRecommendation(waypoint: Waypoint, fitness: FitnessLevel): number;
  reducePromptDecisions(plan: TripPlan, userHistory: UserHistory): TripPlan;
}
