/**
 * GuideScreen — 景点讲解 Screen（深色科技风）。
 *
 * 展示段落、引用列表、追问输入框。
 *
 * Validates: Requirements 5.2, 5.3
 */

import React, { useState } from 'react';
import {
  View, Text, ScrollView, TextInput,
  TouchableOpacity, StyleSheet, FlatList,
} from 'react-native';

const C = {
  bg: '#0D1117', panel: '#161B22', border: '#30363D',
  primary: '#6366F1', cyan: '#22D3EE', text: '#F0F6FC', muted: '#8B949E',
};

interface ReferenceItem {
  title: string;
  source: string;
  excerpt?: string;
}

interface GuideParagraph {
  topic: string;
  text: string;
  citationIndexes: number[];
}

interface GuideScreenProps {
  poiName: string;
  summary: string;
  paragraphs: GuideParagraph[];
  references: ReferenceItem[];
  hasAuthoritativeData: boolean;
  onAskFollowUp: (question: string) => Promise<string>;
}

export function GuideScreen({
  poiName, summary, paragraphs, references, hasAuthoritativeData, onAskFollowUp,
}: GuideScreenProps): React.JSX.Element {
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState<{ q: string; a: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [showRefs, setShowRefs] = useState(false);

  const handleAsk = async () => {
    if (!question.trim() || loading) return;
    const q = question.trim();
    setQuestion('');
    setLoading(true);
    try {
      const a = await onAskFollowUp(q);
      setAnswers(prev => [...prev, { q, a }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.container}>
      {/* 标题 */}
      <View style={s.header}>
        <Text style={s.poiName}>{poiName}</Text>
        {!hasAuthoritativeData && (
          <View style={s.warningBadge}>
            <Text style={s.warningText}>⚠️ 暂无权威资料</Text>
          </View>
        )}
      </View>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* 摘要 */}
        <View style={s.summaryCard}>
          <Text style={s.summaryText}>{summary}</Text>
        </View>

        {/* 段落 */}
        {paragraphs.map((p, i) => (
          <View key={i} style={s.paraCard}>
            <Text style={s.paraTopic}>{p.topic}</Text>
            <Text style={s.paraText}>{p.text}</Text>
            {p.citationIndexes.length > 0 && (
              <View style={s.citations}>
                {p.citationIndexes.map(idx => (
                  <Text key={idx} style={s.citation}>
                    [{idx + 1}] {references[idx]?.source}
                  </Text>
                ))}
              </View>
            )}
          </View>
        ))}

        {/* 追问记录 */}
        {answers.map((item, i) => (
          <View key={i} style={s.qaCard}>
            <Text style={s.qaQuestion}>❓ {item.q}</Text>
            <Text style={s.qaAnswer}>{item.a}</Text>
          </View>
        ))}

        {/* 引用来源 */}
        {references.length > 0 && (
          <TouchableOpacity style={s.refToggle} onPress={() => setShowRefs(!showRefs)}>
            <Text style={s.refToggleText}>
              {showRefs ? '▼ 收起引用来源' : '▶ 查看引用来源'} ({references.length})
            </Text>
          </TouchableOpacity>
        )}
        {showRefs && references.map((ref, i) => (
          <View key={i} style={s.refItem}>
            <Text style={s.refIndex}>[{i + 1}]</Text>
            <View style={s.refContent}>
              <Text style={s.refTitle}>{ref.title}</Text>
              <Text style={s.refSource}>{ref.source}</Text>
              {ref.excerpt && <Text style={s.refExcerpt}>{ref.excerpt}</Text>}
            </View>
          </View>
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* 追问输入框 */}
      <View style={s.inputArea}>
        <TextInput
          style={s.input}
          value={question}
          onChangeText={setQuestion}
          placeholder="追问关于此景点的问题..."
          placeholderTextColor={C.muted}
          multiline
          maxLength={200}
          textAlignVertical="center"
        />
        <TouchableOpacity
          style={[s.askBtn, (!question.trim() || loading) && s.askBtnOff]}
          onPress={handleAsk}
          disabled={!question.trim() || loading}
        >
          <Text style={s.askBtnText}>{loading ? '···' : '问'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { padding: 20, paddingTop: 60, paddingBottom: 12 },
  poiName: { fontSize: 26, fontWeight: '700', color: C.text, marginBottom: 8 },
  warningBadge: { backgroundColor: 'rgba(239,68,68,0.15)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  warningText: { fontSize: 13, color: '#EF4444' },
  scroll: { flex: 1, paddingHorizontal: 16 },
  summaryCard: { backgroundColor: C.panel, borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.border },
  summaryText: { fontSize: 15, color: C.text, lineHeight: 24 },
  paraCard: { backgroundColor: C.panel, borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: C.border },
  paraTopic: { fontSize: 14, fontWeight: '700', color: C.cyan, marginBottom: 8 },
  paraText: { fontSize: 15, color: C.text, lineHeight: 24 },
  citations: { marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  citation: { fontSize: 11, color: C.muted, backgroundColor: 'rgba(99,102,241,0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  qaCard: { backgroundColor: 'rgba(99,102,241,0.08)', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(99,102,241,0.3)' },
  qaQuestion: { fontSize: 14, fontWeight: '600', color: C.cyan, marginBottom: 8 },
  qaAnswer: { fontSize: 15, color: C.text, lineHeight: 22 },
  refToggle: { paddingVertical: 10 },
  refToggleText: { fontSize: 13, color: C.primary },
  refItem: { flexDirection: 'row', marginBottom: 10, gap: 8 },
  refIndex: { fontSize: 12, color: C.muted, width: 24 },
  refContent: { flex: 1 },
  refTitle: { fontSize: 13, fontWeight: '600', color: C.text },
  refSource: { fontSize: 12, color: C.muted, marginTop: 2 },
  refExcerpt: { fontSize: 12, color: C.muted, marginTop: 4, fontStyle: 'italic' },
  inputArea: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: C.panel, borderTopWidth: 1, borderTopColor: C.border, gap: 8,
  },
  input: {
    flex: 1, minHeight: 42, maxHeight: 100,
    backgroundColor: '#21262D', borderRadius: 21,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 15, color: C.text, textAlignVertical: 'center',
    borderWidth: 1, borderColor: C.border,
  },
  askBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center',
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 8, elevation: 5,
  },
  askBtnOff: { backgroundColor: C.border, shadowOpacity: 0 },
  askBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
