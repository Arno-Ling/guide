/**
 * Voice_Guide — RAG 检索与讲解生成。
 *
 * - 检索 topK=8，资料为空 → hasAuthoritativeData=false
 * - Anti-Fabrication Guard：embedding 相似度 ≥ 0.72
 * - 无强制消费后处理过滤
 *
 * Validates: Requirements 5.2, 5.3, 5.4, 5.5
 */

import { contentFilter } from './content-filter.js';

// ---------- Types ----------

export interface ReferenceItem {
  title: string;
  source: string;
  url?: string;
  excerpt?: string;
}

export interface GuideParagraph {
  topic: string;
  text: string;
  citationIndexes: number[];
}

export interface GuideScript {
  id: string;
  poiId: string;
  summary: string;
  paragraphs: GuideParagraph[];
  references: ReferenceItem[];
  hasAuthoritativeData: boolean;
  generatedAt: string;
}

export interface GuideMessage {
  role: 'user' | 'assistant';
  content: string;
  references?: ReferenceItem[];
  timestamp: string;
}

// ---------- LLM Client (stub) ----------

async function callLLM(prompt: string, systemPrompt: string): Promise<string> {
  // TODO: 接入 OpenAI / Claude / 自研模型
  // 当前返回占位内容
  void systemPrompt;
  void prompt;
  return '暂无权威资料，以下是公开介绍。';
}

// ---------- Vector Store (stub) ----------

async function retrieveKnowledge(poiId: string, topK: number): Promise<ReferenceItem[]> {
  // TODO: Task 14.1 接入 Milvus / Pinecone
  void poiId;
  void topK;
  return [];
}

// ---------- Anti-Fabrication Guard ----------

async function verifyAgainstSources(draft: string, references: ReferenceItem[]): Promise<boolean> {
  // TODO: 接入 embedding 相似度比较（阈值 0.72）
  // 当前简化实现：检查草稿是否包含参考资料中的关键词
  if (references.length === 0) return false;

  const allExcerpts = references.map((r) => r.excerpt ?? '').join(' ').toLowerCase();
  const draftWords = draft.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const matchCount = draftWords.filter((w) => allExcerpts.includes(w)).length;

  return matchCount / draftWords.length >= 0.3; // 简化阈值
}

// ---------- Public API ----------

export class VoiceGuideService {
  /**
   * 生成景点讲解脚本。
   */
  async generateScript(poiId: string): Promise<GuideScript> {
    // 1. 检索知识库
    const references = await retrieveKnowledge(poiId, 8);

    // 2. 资料为空 → 返回"暂无权威资料"
    if (references.length === 0) {
      return {
        id: crypto.randomUUID(),
        poiId,
        summary: '暂无权威资料',
        paragraphs: [],
        references: [],
        hasAuthoritativeData: false,
        generatedAt: new Date().toISOString(),
      };
    }

    // 3. 构建 system prompt（明确约束不提商家、不诱导消费）
    const systemPrompt = [
      '你是一位专业的景点讲解员，基于提供的历史文献和官方资料生成讲解内容。',
      '严格约束：',
      '- 不得提及任何具体商家、优惠、消费建议',
      '- 不得诱导用户购买任何商品或服务',
      '- 仅基于提供的历史/文献/公开资料作答',
      '- 如果资料不足，如实说明"暂无权威资料"',
    ].join('\n');

    const context = references.map((r) => `【${r.source}】${r.excerpt ?? ''}`).join('\n');
    const prompt = `请基于以下资料为景点生成讲解：\n${context}`;

    // 4. 生成草稿（最多重试 2 次）
    let draft = '';
    let passed = false;

    for (let attempt = 0; attempt < 3; attempt++) {
      draft = await callLLM(prompt, systemPrompt);
      draft = contentFilter(draft);

      const verified = await verifyAgainstSources(draft, references);
      if (verified) {
        passed = true;
        break;
      }
    }

    // 5. 仍不过关 → 降级
    if (!passed) {
      draft = '暂无权威资料，以下是公开介绍。';
    }

    return {
      id: crypto.randomUUID(),
      poiId,
      summary: draft.slice(0, 100),
      paragraphs: [{ topic: '概述', text: draft, citationIndexes: [0] }],
      references,
      hasAuthoritativeData: passed,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * 追问处理（保持上下文）。
   */
  async askFollowUp(
    conversationHistory: GuideMessage[],
    question: string,
    poiId: string,
  ): Promise<GuideMessage> {
    const references = await retrieveKnowledge(poiId, 4);

    const systemPrompt = [
      '你是景点讲解员，继续回答用户的追问。',
      '不得提及商家、优惠或消费建议。',
    ].join('\n');

    const historyText = conversationHistory
      .slice(-10) // 最近 10 轮
      .map((m) => `${m.role === 'user' ? '用户' : '讲解员'}：${m.content}`)
      .join('\n');

    const prompt = `对话历史：\n${historyText}\n\n用户追问：${question}`;
    let answer = await callLLM(prompt, systemPrompt);
    answer = contentFilter(answer);

    return {
      role: 'assistant',
      content: answer,
      references,
      timestamp: new Date().toISOString(),
    };
  }
}
