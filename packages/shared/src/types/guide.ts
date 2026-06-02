// Source: design.md §3.7 讲解与知识库

import type { ReferenceItem } from './poi';

// Validates: Requirements 5
export interface GuideScript {
  id: string;
  poiId: string;
  summary: string;
  paragraphs: GuideParagraph[];
  references: ReferenceItem[]; // R5.2 资料来源
  hasAuthoritativeData: boolean; // R5.4 资料缺失标记
  generatedAt: string;
}

export interface GuideParagraph {
  topic: string;
  text: string;
  citationIndexes: number[]; // 引用 references 的索引
}

export interface GuideConversation {
  id: string;
  userId: string;
  poiId: string;
  messages: GuideMessage[]; // R5.3 追问上下文
  createdAt: string;
}

export interface GuideMessage {
  role: 'user' | 'assistant';
  content: string;
  references?: ReferenceItem[];
  timestamp: string;
}
