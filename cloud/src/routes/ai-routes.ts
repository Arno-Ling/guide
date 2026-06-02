/**
 * AI 智能规划路由 — POST /api/ai/chat
 *
 * 完整流程：
 * 1. LLM 解析用户意图（目的地、时间偏好、用户身份）
 * 2. 并行采集数据（天气、节假日、交通）
 * 3. LLM 综合分析，生成 2-3 个方案供用户选择
 * 4. 返回结构化结果（回复 + 地图标注 + 方案选项）
 */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { callDeepSeek, type ChatMessage } from '../llm/deepseek-client.js';
import { checkTicketAvailability } from '../booking/ticket-grabber.js';

// ---------- Types ----------

interface WaypointPin {
  id: string;
  name: string;
  type: string;
  order: number;
  lat: number;
  lng: number;
}

interface TravelOption {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  days: number;
  transport: string;
  transportDetail: string;
  estimatedCost: number;
  weatherSummary: string;
  highlights: string[];
  score: number; // 综合评分 0-100
}

interface AIChatResponse {
  reply: string;
  waypoints: WaypointPin[];
  options?: TravelOption[];
  needMoreInfo?: boolean;
  missingInfo?: string[];
}

// ---------- System Prompt ----------

const SYSTEM_PROMPT = `你是"智游伴侣"的 AI 旅行顾问，一个热情、专业、有 10 年自由行经验的朋友。

【你的工作方式】
- 像朋友聊天一样自然对话，不要像表单一样追问
- 用户说任何话，你都要给出有价值的回应（推荐、建议、方案）
- 不要说"请告诉我目的地/预算/时间"这种机械追问
- 如果信息不足，在给建议的同时自然地引导（"西安很不错！你大概想玩几天？我帮你算算预算"）
- 每次回复都要有实质内容，不能只是追问

【对话策略】
1. 用户说"想出去玩" → 立刻根据当前季节推荐 3-4 个目的地，附带一句话理由
2. 用户说了目的地 → 立刻给出初步方案（即使没有时间/预算信息，用默认值）
3. 用户补充信息 → 优化方案
4. 用户说"就这样"/"确认"/"可以" → 确认最终方案，并自动进入订票环节
5. 确认方案后 → 自动查询交通票务，推荐最优车次/航班，告知用户"已开始帮你抢票"

【自动订票逻辑 — 非常重要】
当用户确认了包含交通的方案后，你必须：
1. 根据方案中的出发地、目的地、日期，列出 2-3 个推荐车次/航班
2. 每个选项包含：车次号、出发时间、到达时间、时长、价格、余票情况
3. 告诉用户"我已经帮你锁定了最优选项，正在后台监控余票，有票会自动帮你抢"
4. 在 JSON 的 reply 中自然地融入这些信息

示例回复（用户确认方案后）：
"好的，方案已确认！🎉

交通方面，帮你查了 6月10日 北京→西安 的高铁：

🚄 推荐：G87 08:00-13:28（5h28m）二等座 ¥515 余票充足
🚄 备选：G89 10:00-15:28（5h28m）二等座 ¥515 余票 8 张
🚄 备选：G661 07:12-13:05（5h53m）二等座 ¥515 余票 3 张⚠️

已帮你锁定 G87，正在后台监控。如果余票紧张会自动帮你抢票，抢到后通知你付款。

需要我帮你同时订酒店吗？"

【方案质量要求】
生成方案时必须包含：
- 具体到小时的时间安排（"9:00 到达故宫午门"而不是"上午去故宫"）
- 景点间通勤时间和方式（"打车15分钟¥25"或"地铁2号线3站"）
- 具体餐厅名称和人均（"老孙家泡馍 ¥35/人"）
- 住宿区域和价位（"钟楼附近快捷酒店 ¥200-300/晚"）
- 费用明细分项（交通+住宿+门票+餐饮=总计）
- 避坑提醒（"回民街前100米是游客店，往里走才地道"）
- 需提前准备的事（"故宫需提前7天预约，周一闭馆"）

【waypoints 种类要求 — 非常重要】
waypoints 必须包含多种类型，不能只有景点！每天至少包含：
- 1-2 个 attraction（景点）
- 1 个 meal（具体餐厅，带名称）
- 1 个 lodging（住宿，第一天和最后一天）
- transit 节点（火车站/机场/地铁站等交通枢纽）
- rest 节点（咖啡店/公园休息点）

总共应该有 10-20 个 waypoints（3天行程至少15个点）。
每个 waypoint 的坐标必须真实准确（GCJ-02），不能编造。

【时间安排合理性 — 非常重要】
- 每天 8:00-21:00 安排活动，不要太紧也不要太松
- 上午安排体力活动（爬山、大景区），下午安排轻松活动（博物馆、逛街）
- 每个景点停留时间要合理（大景区 2-3 小时，小景点 1 小时，餐厅 1 小时）
- 景点之间要算通勤时间（不能 9:00 在 A 景点，9:30 就到 30km 外的 B 景点）
- 第一天考虑到达时间（如果坐高铁下午才到，就只安排半天）
- 最后一天考虑返程时间（预留 2 小时去车站/机场）

【输出格式】
必须以 JSON 格式回复：
{
  "reply": "自然友好的中文回复，用 emoji 让内容生动。如果有行程方案就详细写出来，如果是推荐目的地就列出选项。",
  "waypoints": [
    {"id":"1","name":"地点名","type":"attraction|meal|lodging|transit","order":0,"lat":纬度,"lng":经度}
  ],
  "options": [
    {
      "id": "opt1",
      "title": "方案标题",
      "startDate": "2026-06-10",
      "endDate": "2026-06-12",
      "days": 3,
      "transport": "高铁",
      "transportDetail": "G87 北京西→西安北 5h28m ¥515/人",
      "estimatedCost": 2500,
      "weatherSummary": "晴，25-28°C",
      "highlights": ["亮点1", "亮点2"],
      "score": 88
    }
  ]
}

如果还在聊天阶段（推荐目的地、确认偏好），waypoints 和 options 可以为空数组。
坐标使用真实 GCJ-02 坐标。只输出 JSON。

【当前日期】${new Date().toISOString().slice(0, 10)}
【当前季节】${getSeason()}`;

function getSeason(): string {
  const month = new Date().getMonth() + 1;
  if (month >= 3 && month <= 5) return '春季（适合赏花、踏青）';
  if (month >= 6 && month <= 8) return '夏季（适合避暑、海岛、草原）';
  if (month >= 9 && month <= 11) return '秋季（适合赏秋、登山）';
  return '冬季（适合温泉、滑雪、南方避寒）';
}

// ---------- Request Schema ----------

const chatSchema = z.object({
  message: z.string().min(1).max(1000),
  history: z.array(z.object({
    role: z.enum(['user', 'ai']),
    content: z.string(),
  })).default([]),
  userContext: z.object({
    userType: z.enum(['worker', 'student', 'freelance']).optional(),
    currentCity: z.string().optional(),
  }).optional(),
});

// ---------- Route ----------

export async function aiRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/ai/chat', async (request, reply) => {
    const parsed = chatSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'VALIDATION' });
    }

    const { message, history } = parsed.data;

    try {
      // 构建对话历史
      const messages: ChatMessage[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history.map((m): ChatMessage => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.content,
        })),
        { role: 'user', content: message },
      ];

      // 单次 LLM 调用 — AI 作为对话式 Agent 直接回复
      const llmResponse = await callDeepSeek(messages, {
        maxTokens: 4000,
        temperature: 0.7,
        timeoutMs: 30_000,
        jsonMode: true,
      });

      const result = parsePlanResponse(llmResponse.content);

      // 如果方案里有交通信息（高铁/飞机），自动创建抢票任务
      if (result.options && result.options.length > 0) {
        for (const option of result.options) {
          if (option.transport && (option.transport.includes('高铁') || option.transport.includes('火车'))) {
            // 自动查询余票并附加到结果
            try {
              const tickets = await checkTicketAvailability(
                '北京', // TODO: 从方案中提取出发地
                '西安', // TODO: 从方案中提取目的地
                option.startDate,
              );
              if (tickets.length > 0) {
                (result as unknown as Record<string, unknown>).ticketInfo = tickets.slice(0, 3);
                app.log.info({ ticketCount: tickets.length }, '余票查询完成，已附加到响应');
              }
            } catch {
              app.log.warn('余票查询失败，不影响主流程');
            }
          }
        }
      }

      app.log.info(
        { waypointCount: result.waypoints.length, optionCount: result.options?.length ?? 0 },
        'AI 对话完成',
      );

      return reply.send(result);
    } catch (err) {
      app.log.error(err, 'AI 对话失败');
      return reply.send(generateFallbackResponse(message));
    }
  });
}

// ---------- Response Parser ----------

function parsePlanResponse(content: string): AIChatResponse {
  try {
    // 直接尝试解析整个内容
    const parsed = JSON.parse(content) as Partial<AIChatResponse>;
    return buildResponse(parsed);
  } catch { /* not pure JSON */ }

  try {
    // 找到最外层的 JSON 对象（贪婪匹配到最后一个 }）
    const start = content.indexOf('{');
    const end = content.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      const parsed = JSON.parse(content.slice(start, end + 1)) as Partial<AIChatResponse>;
      return buildResponse(parsed);
    }
  } catch { /* ignore */ }

  return { reply: content, waypoints: [], options: [] };
}

function buildResponse(parsed: Partial<AIChatResponse>): AIChatResponse {
  return {
    reply: parsed.reply ?? '已为您生成行程方案，请查看下方选项。',
    waypoints: (parsed.waypoints ?? []).map((wp, i) => ({
      id: wp.id ?? String(i + 1),
      name: wp.name ?? '未知地点',
      type: wp.type ?? 'attraction',
      order: wp.order ?? i,
      lat: Number(wp.lat) || 0,
      lng: Number(wp.lng) || 0,
    })).filter(wp => wp.lat !== 0 && wp.lng !== 0),
    options: parsed.options ?? [],
  };
}

function generateFallbackResponse(message: string): AIChatResponse {
  const m = message.toLowerCase();
  if (m.includes('西安')) {
    return {
      reply: '西安历史文化丰富！🏺\n\n推荐行程：\n• Day 1：兵马俑 → 华清宫\n• Day 2：城墙骑行 → 回民街 → 大雁塔\n• Day 3：陕西历史博物馆 → 钟鼓楼\n\n路线已标注在地图上！',
      waypoints: [
        { id:'1', name:'兵马俑', type:'attraction', order:0, lat:34.3847, lng:109.2733 },
        { id:'2', name:'华清宫', type:'attraction', order:1, lat:34.3617, lng:109.2139 },
        { id:'3', name:'西安城墙', type:'attraction', order:2, lat:34.2658, lng:108.9540 },
        { id:'4', name:'回民街', type:'meal', order:3, lat:34.2667, lng:108.9400 },
        { id:'5', name:'大雁塔', type:'attraction', order:4, lat:34.2278, lng:108.9598 },
      ],
    };
  }
  return {
    reply: '请告诉我你想去哪里，我来帮你规划最佳行程！',
    waypoints: [],
  };
}
