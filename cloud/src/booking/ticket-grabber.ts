/**
 * 自动抢票服务 — 云端余票监控 + 开售抢票。
 *
 * 流程：
 * 1. 用户设置抢票任务（车次/日期/座位类型）
 * 2. 云端 BullMQ 定时任务轮询余票
 * 3. 发现有票 → 推送通知到用户手机
 * 4. 移动端 AccessibilityService 自动操作 12306/携程下单
 * 5. 到付款环节暂停，等用户确认
 */

// ---------- Types ----------

export interface GrabTicketTask {
  id: string;
  userId: string;
  /** 出发站 */
  fromStation: string;
  /** 到达站 */
  toStation: string;
  /** 出发日期 YYYY-MM-DD */
  date: string;
  /** 目标车次（可选，不填则抢任意有票车次） */
  trainNo?: string;
  /** 座位类型优先级 */
  seatPreference: SeatType[];
  /** 乘客信息 */
  passengers: PassengerInfo[];
  /** 任务状态 */
  status: 'pending' | 'monitoring' | 'found' | 'grabbing' | 'success' | 'failed';
  /** 开售时间（如果是预售票） */
  saleStartTime?: string;
  /** 创建时间 */
  createdAt: string;
  /** 最后检查时间 */
  lastCheckedAt?: string;
  /** 检查次数 */
  checkCount: number;
}

export type SeatType = 'business' | 'first' | 'second' | 'soft_sleeper' | 'hard_sleeper' | 'hard_seat' | 'no_seat';

export interface PassengerInfo {
  name: string;
  idType: 'id_card' | 'passport';
  idNumber: string;
  phone: string;
}

export interface TicketAvailability {
  trainNo: string;
  fromStation: string;
  toStation: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  seats: Record<SeatType, { available: boolean; count: number; price: number }>;
}

export interface GrabResult {
  taskId: string;
  success: boolean;
  trainNo?: string;
  seatType?: SeatType;
  orderNo?: string;
  message: string;
  /** 是否需要用户手动付款 */
  needPayment: boolean;
}

// ---------- 余票查询（模拟 12306 API） ----------

/**
 * 查询余票。
 *
 * 实际实现需要：
 * - 12306 余票查询 API（需要处理验证码、Cookie）
 * - 或携程/去哪儿的余票 API（更稳定但数据有延迟）
 */
export async function checkTicketAvailability(
  fromStation: string,
  toStation: string,
  _date: string,
  trainNo?: string,
): Promise<TicketAvailability[]> {
  // TODO: 接入真实 12306 余票查询
  // 当前返回模拟数据用于开发测试

  // 模拟查询延迟
  await new Promise(resolve => setTimeout(resolve, 500));

  // 模拟余票数据
  const trains: TicketAvailability[] = [
    {
      trainNo: 'G87',
      fromStation,
      toStation,
      departureTime: '08:00',
      arrivalTime: '13:28',
      duration: '5h28m',
      seats: {
        business: { available: false, count: 0, price: 1748 },
        first: { available: true, count: 3, price: 933 },
        second: { available: true, count: 15, price: 515 },
        soft_sleeper: { available: false, count: 0, price: 0 },
        hard_sleeper: { available: false, count: 0, price: 0 },
        hard_seat: { available: false, count: 0, price: 0 },
        no_seat: { available: true, count: 50, price: 515 },
      },
    },
    {
      trainNo: 'G89',
      fromStation,
      toStation,
      departureTime: '10:00',
      arrivalTime: '15:28',
      duration: '5h28m',
      seats: {
        business: { available: true, count: 2, price: 1748 },
        first: { available: false, count: 0, price: 933 },
        second: { available: true, count: 8, price: 515 },
        soft_sleeper: { available: false, count: 0, price: 0 },
        hard_sleeper: { available: false, count: 0, price: 0 },
        hard_seat: { available: false, count: 0, price: 0 },
        no_seat: { available: true, count: 30, price: 515 },
      },
    },
  ];

  if (trainNo) {
    return trains.filter(t => t.trainNo === trainNo);
  }

  return trains;
}

// ---------- 抢票策略 ----------

/**
 * 根据用户偏好选择最佳车次和座位。
 */
export function selectBestTicket(
  availability: TicketAvailability[],
  seatPreference: SeatType[],
  trainNo?: string,
): { train: TicketAvailability; seatType: SeatType } | null {
  // 如果指定了车次，只看那个车次
  const candidates = trainNo
    ? availability.filter(t => t.trainNo === trainNo)
    : availability;

  for (const train of candidates) {
    for (const seatType of seatPreference) {
      const seat = train.seats[seatType];
      if (seat && seat.available && seat.count > 0) {
        return { train, seatType };
      }
    }
  }

  return null;
}

// ---------- 抢票任务执行 ----------

/**
 * 执行抢票任务。
 *
 * 1. 查询余票
 * 2. 找到合适的票 → 通知移动端
 * 3. 移动端 AccessibilityService 自动操作下单
 */
export async function executeGrabTask(task: GrabTicketTask): Promise<GrabResult> {
  // 1. 查询余票
  const availability = await checkTicketAvailability(
    task.fromStation,
    task.toStation,
    task.date,
    task.trainNo,
  );

  // 2. 选择最佳票
  const best = selectBestTicket(availability, task.seatPreference, task.trainNo);

  if (!best) {
    return {
      taskId: task.id,
      success: false,
      message: '暂无余票，继续监控中...',
      needPayment: false,
    };
  }

  // 3. 有票！生成抢票指令
  return {
    taskId: task.id,
    success: true,
    trainNo: best.train.trainNo,
    seatType: best.seatType,
    message: `发现余票！${best.train.trainNo} ${best.train.departureTime} ${seatTypeLabel(best.seatType)} ¥${best.train.seats[best.seatType].price}`,
    needPayment: true,
  };
}

// ---------- 抢票指令（发送给移动端 AccessibilityService） ----------

export interface GrabCommand {
  /** 目标 App */
  targetApp: 'ctrip' | '12306';
  /** 操作步骤 */
  steps: GrabStep[];
}

export interface GrabStep {
  action: 'open_app' | 'click_text' | 'input_text' | 'click_position' | 'wait' | 'swipe' | 'confirm_payment';
  params: Record<string, string | number>;
  /** 等待条件（等待某个文本出现） */
  waitFor?: string;
  /** 超时毫秒 */
  timeout?: number;
}

/**
 * 生成携程抢票操作步骤。
 */
export function generateCtripGrabSteps(
  task: GrabTicketTask,
  trainNo: string,
  seatType: SeatType,
): GrabCommand {
  const passenger = task.passengers[0];

  return {
    targetApp: 'ctrip',
    steps: [
      // 1. 打开携程
      { action: 'open_app', params: { package: 'ctrip.android.view' }, timeout: 5000 },
      // 2. 等待首页加载
      { action: 'wait', params: { ms: 2000 }, waitFor: '火车票' },
      // 3. 点击"火车票"
      { action: 'click_text', params: { text: '火车票' }, timeout: 3000 },
      // 4. 等待搜索页
      { action: 'wait', params: { ms: 1000 }, waitFor: '出发地' },
      // 5. 输入出发站
      { action: 'click_text', params: { text: '出发地' }, timeout: 2000 },
      { action: 'input_text', params: { text: task.fromStation }, timeout: 2000 },
      { action: 'click_text', params: { text: task.fromStation }, timeout: 2000 },
      // 6. 输入到达站
      { action: 'click_text', params: { text: '到达地' }, timeout: 2000 },
      { action: 'input_text', params: { text: task.toStation }, timeout: 2000 },
      { action: 'click_text', params: { text: task.toStation }, timeout: 2000 },
      // 7. 选择日期
      { action: 'click_text', params: { text: '出发日期' }, timeout: 2000 },
      { action: 'click_text', params: { text: task.date.slice(8) }, timeout: 2000 }, // 点击日期数字
      // 8. 搜索
      { action: 'click_text', params: { text: '查询' }, timeout: 3000 },
      // 9. 等待结果
      { action: 'wait', params: { ms: 3000 }, waitFor: trainNo },
      // 10. 选择车次
      { action: 'click_text', params: { text: trainNo }, timeout: 3000 },
      // 11. 选择座位类型
      { action: 'click_text', params: { text: seatTypeLabel(seatType) }, timeout: 2000 },
      // 12. 点击预订
      { action: 'click_text', params: { text: '预订' }, timeout: 3000 },
      // 13. 等待填写乘客信息页
      { action: 'wait', params: { ms: 2000 }, waitFor: '乘客' },
      // 14. 添加乘客（如果需要）
      { action: 'click_text', params: { text: passenger.name }, timeout: 3000 },
      // 15. 提交订单
      { action: 'click_text', params: { text: '提交订单' }, timeout: 3000 },
      // 16. 到付款页面停下，等用户确认
      { action: 'confirm_payment', params: { message: `请确认付款：${trainNo} ${seatTypeLabel(seatType)}` }, timeout: 60000 },
    ],
  };
}

// ---------- Helpers ----------

function seatTypeLabel(type: SeatType): string {
  const labels: Record<SeatType, string> = {
    business: '商务座',
    first: '一等座',
    second: '二等座',
    soft_sleeper: '软卧',
    hard_sleeper: '硬卧',
    hard_seat: '硬座',
    no_seat: '无座',
  };
  return labels[type] ?? type;
}
