import type {
  DecisionEngine,
  TripRequest,
  UserContext,
  TripPlan,
  TransportRecommendation,
  TransportMode,
  Waypoint,
  FitnessLevel,
  UserHistory,
} from './types.js';
import { recommendTransport } from './scoring.js';
import { adjustByFitness } from './fitness-adjuster.js';
import { computeWaterRecommendation } from './water-calculator.js';
import { reducePromptDecisions } from './learning-adapter.js';

/**
 * Decision_Engine 骨架实现。
 *
 * 协调各子模块完成行程规划主流程。
 * planTrip 的完整实现在 plan-trip.ts（Task 7.6）。
 *
 * Validates: Requirements 1.1, 1.3, 11.C.13
 */
export class DecisionEngineImpl implements DecisionEngine {
  async planTrip(request: TripRequest, context: UserContext): Promise<TripPlan> {
    // 完整实现见 plan-trip.ts（Task 7.6）
    // 此处为骨架，确保接口契约可编译
    const transport = await this.recommendTransport(
      request,
      request.transportPreference ?? ['self_drive', 'public', 'flight', 'train'],
    );

    const plan: TripPlan = {
      id: crypto.randomUUID(),
      userId: context.userId,
      status: 'draft',
      title: `${request.origin.name} → ${request.destination.name}`,
      origin: request.origin,
      destination: request.destination,
      startDate: request.startDate,
      endDate: request.endDate,
      budget: request.budget,
      fitnessLevel: request.fitness,
      transportPreference: request.transportPreference ?? [],
      recommendedTransport: transport.mode,
      recommendationReason: transport.reason,
      waypoints: [],
      totalEstimatedCost: { amount: 0, currency: 'CNY' },
      totalWaterRecommendationMl: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      offlineSyncVersion: 1,
    };

    // 应用体能调整
    const adjusted = this.adjustByFitness(plan, request.fitness);

    // 应用学习效应
    const reduced = this.reducePromptDecisions(adjusted, context.history);

    return reduced;
  }

  async recommendTransport(
    request: TripRequest,
    options: TransportMode[],
  ): Promise<TransportRecommendation> {
    return recommendTransport(request, options);
  }

  adjustByFitness(plan: TripPlan, fitness: FitnessLevel): TripPlan {
    return adjustByFitness(plan, fitness);
  }

  computeWaterRecommendation(waypoint: Waypoint, fitness: FitnessLevel): number {
    return computeWaterRecommendation(waypoint, fitness);
  }

  reducePromptDecisions(plan: TripPlan, userHistory: UserHistory): TripPlan {
    return reducePromptDecisions(plan, userHistory);
  }
}
