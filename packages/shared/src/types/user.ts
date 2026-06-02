// Source: design.md §3.4 用户与偏好

// Validates: Requirements 8
export interface UserPreference {
  userId: string;
  walkingStamina: 'low' | 'medium' | 'high'; // R1.6
  hikingStamina: 'low' | 'medium' | 'high';
  dietaryRestrictions: string[];
  preferredCuisines: string[];
  preferredAttractionTypes: string[];
  travelPace: 'slow' | 'normal' | 'fast';
  musicGenres?: string[]; // R10.2
  photoStyle?: 'candid' | 'scenery' | 'portrait'; // R10.1
  crossDeviceSyncEnabled: boolean; // R8.4
  encryptionKeyRef?: string; // 端到端加密密钥引用
  localUpdatedAt: string;
  lastSyncAt?: string;
}

export interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  phone: string;
  relation: string;
  priority: number; // 多个联系人按优先级
}
