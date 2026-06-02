/**
 * Safety_Module — 云端紧急救助。
 *
 * - triggerEmergency：并行通知所有紧急联系人
 * - 响应时间必须 ≤5000ms
 * - 指标上报 emergency_dispatch_duration_ms
 *
 * Validates: Requirements 7.2
 */

// ---------- Types ----------

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  priority: number;
}

export interface EmergencyLocation {
  lat: number;
  lng: number;
  address?: string;
  accuracy?: number;
}

export interface EmergencyTriggerResult {
  success: boolean;
  notifiedContacts: string[];
  failedContacts: string[];
  responseTimeMs: number;
  timestamp: string;
}

// ---------- Constants ----------

const EMERGENCY_TIMEOUT_MS = 5000;

// ---------- Public API ----------

export class SafetyModule {
  /**
   * 触发紧急救助。
   * 并行通知所有紧急联系人，硬截止 5 秒。
   */
  async triggerEmergency(
    userId: string,
    location: EmergencyLocation,
    contacts: EmergencyContact[],
    message?: string,
  ): Promise<EmergencyTriggerResult> {
    const startTime = Date.now();

    const emergencyMessage = message ?? `紧急求助！用户 ${userId} 需要帮助。位置：${location.lat},${location.lng}`;

    // 并行通知所有联系人（带超时）
    const notifyPromises = contacts.map((contact) =>
      withTimeout(
        this.notifyContact(contact, emergencyMessage, location),
        EMERGENCY_TIMEOUT_MS,
      ).then(() => ({ success: true, id: contact.id }))
        .catch(() => ({ success: false, id: contact.id })),
    );

    const results = await Promise.all(notifyPromises);
    const responseTimeMs = Date.now() - startTime;

    const notifiedContacts = results.filter((r) => r.success).map((r) => r.id);
    const failedContacts = results.filter((r) => !r.success).map((r) => r.id);

    return {
      success: notifiedContacts.length > 0,
      notifiedContacts,
      failedContacts,
      responseTimeMs,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * 通知单个紧急联系人（短信 + 推送）。
   */
  private async notifyContact(
    contact: EmergencyContact,
    message: string,
    location: EmergencyLocation,
  ): Promise<void> {
    // TODO: 接入阿里云短信网关
    // 当前为模拟实现
    void contact;
    void message;
    void location;

    // 模拟网络延迟
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

// ---------- Stationary Detector ----------

export interface StationaryState {
  userId: string;
  lastMovedAt: string;
  lastLocation: EmergencyLocation;
  stationaryMinutes: number;
  alertSent: boolean;
}

/**
 * 不动检测 — 距离 < 50m 且无 App 交互超过阈值分钟数。
 */
export class StationaryDetector {
  private readonly thresholdMinutes: number;

  constructor(thresholdMinutes = 60) {
    this.thresholdMinutes = thresholdMinutes;
  }

  isStationary(state: StationaryState): boolean {
    return state.stationaryMinutes >= this.thresholdMinutes;
  }

  computeDistance(loc1: EmergencyLocation, loc2: EmergencyLocation): number {
    const R = 6371000; // 地球半径（米）
    const dLat = ((loc2.lat - loc1.lat) * Math.PI) / 180;
    const dLng = ((loc2.lng - loc1.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((loc1.lat * Math.PI) / 180) *
        Math.cos((loc2.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  hasMovedSignificantly(prev: EmergencyLocation, curr: EmergencyLocation): boolean {
    return this.computeDistance(prev, curr) >= 50;
  }
}

// ---------- Helpers ----------

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms);
    promise
      .then((val) => { clearTimeout(timer); resolve(val); })
      .catch((err) => { clearTimeout(timer); reject(err); });
  });
}
