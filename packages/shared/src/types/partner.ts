// Source: design.md §3.6 合作与车辆；AutoGrabParams 来自 design.md §4.7 自动抢票

import type { OtaProvider } from './booking';

// Validates: Requirements 12
export interface PartnerVehicle {
  id: string;
  userId: string;
  kind: 'car' | 'rv';
  brand: string;
  model: string;
  plateNumber: string;
  dimensions?: { length: number; width: number; height: number }; // R12.1 房车尺寸
  powerConsumptionKwh?: number;
  fuelTankLiters?: number;
  smartDriveEnabled: boolean; // R12.2 智驾授权
  campingPreference?: string;
}

export interface TravelPermit {
  id: string;
  userId: string;
  city: string; // 如 "Beijing"
  validFrom: string;
  validTo: string;
  vehicleId: string;
  status: 'applied' | 'approved' | 'rejected';
}

// From design.md §4.7 Partner_Integrator 自动抢票流程（R12.4）
export interface AutoGrabParams {
  type: 'flight' | 'train';
  origin: string;
  destination: string;
  date: string;
  preferredTime?: { from: string; to: string };
  maxPriceCny: number;
  passengers: PassengerInfo[]; // 需用户授权
  otaProviders: OtaProvider[];
}

// Derived from design.md §4.7; full schema to be refined later
// （design.md 未展开 PassengerInfo 的字段，这里给出一个保守的最小集合，
// 后续 Task 20.5 / 合规审查会扩展。）
export interface PassengerInfo {
  name: string;
  idType: 'id_card' | 'passport';
  idNumber: string;
  age?: number;
}
