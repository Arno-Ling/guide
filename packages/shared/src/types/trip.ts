// Source: design.md §3.1 行程与途经点

import type { Booking } from './booking';

// Validates: Requirements 1.1, 1.2, 1.5, 1.6, 1.7
export interface TripPlan {
  id: string;
  userId: string;
  status: 'draft' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  title: string;
  origin: Location;
  destination: Location;
  startDate: string; // ISO 8601
  endDate: string;
  budget: Budget;
  fitnessLevel: FitnessLevel;
  transportPreference: TransportMode[];
  recommendedTransport: TransportMode;
  recommendationReason: string;
  waypoints: Waypoint[];
  bookings: Booking[];
  totalEstimatedCost: Money;
  totalWaterRecommendationMl: number; // R1.7
  createdAt: string;
  updatedAt: string;
  offlineSyncVersion: number; // R13.4 冲突解决用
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
  waterRecommendationMl: number; // R1.7
  intensity: 1 | 2 | 3 | 4 | 5; // 体能强度 1..5
  notes?: string;
}

export interface Location {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
  address?: string;
  city?: string;
  province?: string;
}

export interface Budget {
  totalCap: Money;
  transportCap?: Money;
  lodgingCap?: Money;
  attractionCap?: Money;
  mealCap?: Money;
}

export interface Money {
  amount: number;
  currency: 'CNY' | 'USD';
}

export type FitnessLevel = 'low' | 'medium' | 'high';
export type TransportMode =
  | 'self_drive'
  | 'rv'
  | 'taxi'
  | 'public'
  | 'flight'
  | 'train';
