// Source: design.md §4.12.3 Device_Control_Agent 接口定义（含 §4.12.5/6/7 的派生类型）
//
// 硬约束：
// - `DeviceControlGrant.floatingWindowVisible` 固定为字面量 `true`，
//   编译期阻止任何不显示悬浮窗的代码路径（Property 25）。
// - `DeviceControlGrant.destructiveConfirmRequired` 语义上永远为 `true`
//   （UI 层不允许关闭），但 TS 层保留 boolean 以便序列化/迁移。
// - 敏感输入（`UiAction` kind='input' 且 `isSensitive=true`）运行时禁止由 agent 输入（§4.12.5）。

// Validates: §1.4 无 API 代办；R2 降级；R9.2/9.3 购物跳转用户选择；R12.5 合作接口降级
export interface DeviceControlAgent {
  // 判断某意图是否可由 a11y/自动化完成（可执行性 + 目标 App 是否在设备上）
  canHandle(intent: DeviceControlIntent): Promise<CapabilityAssessment>;

  // 执行任务：发起一次 ReAct 会话。必须以用户已授权的 DeviceControlGrant 启动
  execute(
    intent: DeviceControlIntent,
    grant: DeviceControlGrant,
  ): Promise<DeviceControlResult>;

  // 用户中止（悬浮窗"停止"按钮、后台检测到异常、任务超时等触发）
  abort(sessionId: string, reason: AbortReason): Promise<void>;

  // 暂停并交还用户接管（Reflection 判定不可恢复时）
  handoffToUser(sessionId: string, reason: string): Promise<void>;
}

export interface DeviceControlIntent {
  id: string;
  userId: string;
  tripId?: string;
  category: 'booking' | 'shopping' | 'permit' | 'loyalty' | 'custom';
  targetAppPackage: string; // Android package name / iOS bundle id
  naturalLanguageGoal: string; // "用我的京东积分兑换这个杯子"
  structuredHints?: Record<string, string>; // 预填充的字段
  maxSteps: number; // 上限 40 步，超出自动终止
  requiresPayment: boolean; // 若涉及支付：强制 stepPolicy = 'confirm_every_destructive'
}

// 一次任务 = 一次 grant；不可复用、不可撤销后继续
export interface DeviceControlGrant {
  id: string;
  intentId: string;
  userId: string;
  grantedAt: string;
  expiresAt: string; // 默认 grantedAt + 15min
  allowedTools: DeviceControlToolName[];
  stepPolicy: 'confirm_every_step' | 'confirm_every_destructive' | 'autopilot';
  destructiveConfirmRequired: boolean; // 永远为 true，UI 不允许关闭
  floatingWindowVisible: true; // 硬编码为 true，编译期约束（Property 25）
}

export type DeviceControlToolName =
  | 'a11y_read'
  | 'a11y_click'
  | 'a11y_swipe'
  | 'a11y_input'
  | 'screen_capture'
  | 'app_launch'
  | 'shizuku_start_activity'
  | 'shizuku_input'
  | 'url_scheme'
  | 'app_intents'
  | 'siri_shortcut';

// Derived from design.md §4.12.2 工具分类（a11y / screen / launcher / shizuku / ios_bridge）
// 便于 Capability Assessor / Planning Agent 在 allowedTools 上做按类约束。
export type DeviceControlToolCategory =
  | 'a11y'
  | 'screen'
  | 'launcher'
  | 'shizuku'
  | 'ios_bridge';

export interface CapabilityAssessment {
  capable: boolean;
  preferredPath: 'partner_api' | 'deep_link' | 'device_control' | 'manual_guide';
  reason: string;
  estimatedSteps?: number;
}

export interface DeviceControlResult {
  sessionId: string;
  status:
    | 'completed'
    | 'aborted_by_user'
    | 'handoff_to_user'
    | 'failed'
    | 'timeout';
  completedSteps: number;
  screenshots: string[]; // 云端对象存储 key，保留 7 天供审计
  finalState: Record<string, unknown>;
  abortReason?: AbortReason;
  durationMs: number;
}

export type AbortReason =
  | 'user_tap_stop'
  | 'step_cap_exceeded'
  | 'timeout'
  | 'unexpected_screen'
  | 'payment_step_denied'
  | 'grant_expired'
  | 'permission_revoked';

// 可辨识联合（discriminator = `kind`），所有成员严格按 design.md §4.12.3
export type UiAction =
  | { kind: 'click'; x: number; y: number; nodeId?: string }
  | {
      kind: 'swipe';
      fromX: number;
      fromY: number;
      toX: number;
      toY: number;
      duration: number;
    }
  | { kind: 'input'; nodeId: string; text: string; isSensitive: boolean }
  | { kind: 'back' }
  | { kind: 'home' }
  | { kind: 'wait'; ms: number }
  | { kind: 'launch_app'; packageName: string }
  | { kind: 'request_user_confirmation'; prompt: string };

export interface ReflectionResult {
  success: boolean;
  confidence: number; // 0..1
  observedChange: string;
  recoverable: boolean;
  nextAction?: UiAction;
}

// Derived from design.md §4.12.7 审计与可观测
// 记录意图、grant、每一步 action、每一步前后 screenshot hash、reflection、最终状态、用户每次确认的时间戳。
// 云端保留 7 天后自动清理（配合 R8.5 和 R15.C）。
export interface DeviceControlSession {
  id: string;
  intent: DeviceControlIntent;
  grant: DeviceControlGrant;
  startedAt: string;
  endedAt?: string;
  steps: DeviceControlStepRecord[];
  finalResult?: DeviceControlResult;
  // Property 26 依据：destructive action 执行前必有对应 userConfirmation
  userConfirmations: DeviceControlUserConfirmation[];
}

export interface DeviceControlStepRecord {
  step: number;
  action: UiAction;
  preScreenshotHash: string;
  postScreenshotHash: string;
  reflection: ReflectionResult;
  executedAt: string; // 与 userConfirmation.confirmedAt 配合校验 Property 26
}

export interface DeviceControlUserConfirmation {
  step: number; // 对应 DeviceControlStepRecord.step
  prompt: string;
  confirmed: boolean;
  confirmedAt: string; // 必须早于 DeviceControlStepRecord.executedAt（Property 26）
}
