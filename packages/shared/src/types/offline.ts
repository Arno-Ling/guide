// Source: design.md §3.8 离线与同步

// Validates: Requirements 13
export interface SyncTask {
  id: string;
  type: 'create' | 'update' | 'delete';
  entity: 'trip' | 'preference' | 'booking' | 'feedback';
  payload: unknown;
  localUpdatedAt: string;
  retryCount: number;
  lastError?: string;
}

export interface OfflineCacheEntry<T> {
  key: string;
  value: T;
  fetchedAt: string;
  expiresAt?: string;
}
