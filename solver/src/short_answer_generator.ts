/**
 * 简答题双层极速答案生成器：
 * - 第一层（默认，纯离线模板，< 5ms）：基于命中知识卡 + 数值求解/链式推导/统计结果直接结构化组织答案。
 * - 第二层（可选，本地 Ollama 小模型，默认 3000ms 熔断降级）：仅基于已召回的知识卡与算得数据润色简答要点，绝不编造公式；若未启用、未启动或超时则瞬间无感降级回第一层。
 */

export interface ShortAnswerRefInput {
  title: string;
  displayText: string;
  notes: string;
  source?: string;
}

export interface ShortAnswerRequest {
  prompt: string;
  referenceCards: ShortAnswerRefInput[];
  solveSummaries?: string[];
  useLocalLlm?: boolean;
  ollamaModel?: string;
  ollamaBaseUrl?: string;
  timeoutMs?: number;
}

export interface ShortAnswerResponse {
  answer: string;
  mode: 'offline_template' | 'local_llm';
  model?: string;
  latencyMs: number;
  fallbackReason?: string;
}

function cleanNotePrefix(note: string): string {
  return note.replace(/【仅查阅[^】]*】\s*/g, '').trim();
}

export function buildOfflineTemplateShortAnswer(req: ShortAnswerRequest): string {
  const sections: string[] = [];

  if (req.referenceCards.length > 0) {
    const hasConceptAsk =
      /(?:简述|说明|为何|为什么|区别|差异|对比|原理|危害|成因|作用|措施|分类|铁律|要求|检验|如何|哪[些两类]|写出|替代设备|适用性)/.test(
        req.prompt,
      );
    const isLongMultiTopicConcept =
      (req.solveSummaries?.length ?? 0) === 0 && req.prompt.length >= 55 && req.referenceCards.length >= 4;
    const maxCards = isLongMultiTopicConcept ? 4 : (req.solveSummaries?.length ?? 0) === 0 || hasConceptAsk ? 3 : 2;
    const topCards = req.referenceCards.slice(0, maxCards);
    const lines = topCards.map((c, idx) => {
      const cleaned = cleanNotePrefix(c.notes);
      const source = c.source ? `\n出处：${c.source}` : '';
      return `${topCards.length > 1 ? `(${idx + 1}) ` : ''}【${c.title}】\n核心公式/结论：${c.displayText}\n要点解析：${cleaned}${source}`;
    });
    sections.push(`一、原理与规范要点：\n${lines.join('\n\n')}`);
  }

  if (req.solveSummaries && req.solveSummaries.length > 0) {
    sections.push(`二、计算与选型结论：\n${req.solveSummaries.join('\n')}`);
  }

  if (sections.length === 0) {
    return '暂未命中相关知识卡或可计算结论，请补充核心物理量或技术关键词。';
  }
  return sections.join('\n\n');
}

const PREFERRED_FAST_MODELS = [
  'qwen2.5:0.5b',
  'qwen2.5:1.5b',
  'qwen2.5:3b',
  'llama3.2:1b',
  'llama3.2:3b',
  'gemma2:2b',
  'phi3:mini',
];

async function pickFastOllamaModel(baseUrl: string, signal: AbortSignal): Promise<string | null> {
  const res = await fetch(`${baseUrl}/api/tags`, { method: 'GET', signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { models?: Array<{ name: string; size?: number }> };
  const models = data.models ?? [];
  if (models.length === 0) return null;

  for (const pref of PREFERRED_FAST_MODELS) {
    const hit = models.find((m) => m.name.toLowerCase().startsWith(pref));
    if (hit) return hit.name;
  }
  // 回退选择体积最小的本地模型以保证速度
  const sorted = [...models].sort((a, b) => (a.size ?? Number.MAX_SAFE_INTEGER) - (b.size ?? Number.MAX_SAFE_INTEGER));
  return sorted[0]?.name ?? null;
}

export async function generateShortAnswer(req: ShortAnswerRequest): Promise<ShortAnswerResponse> {
  const started = Date.now();
  const offlineAnswer = buildOfflineTemplateShortAnswer(req);

  if (!req.useLocalLlm) {
    return {
      answer: offlineAnswer,
      mode: 'offline_template',
      latencyMs: Date.now() - started,
    };
  }

  const baseUrl = (req.ollamaBaseUrl ?? 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const timeoutMs = req.timeoutMs ?? 3000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const model = req.ollamaModel ?? (await pickFastOllamaModel(baseUrl, controller.signal));
    if (!model) {
      return {
        answer: offlineAnswer,
        mode: 'offline_template',
        latencyMs: Date.now() - started,
        fallbackReason: '未检测到可用的本地 Ollama 模型，已使用离线模板极速生成',
      };
    }

    const contextBlock = [
      ...req.referenceCards.slice(0, 3).map((c) => `- ${c.title}: ${c.displayText} | ${cleanNotePrefix(c.notes)}`),
      ...(req.solveSummaries ?? []).map((s) => `- 已算数值: ${s}`),
    ].join('\n');

    const llmPrompt = [
      '你是《激光器件及测试技术》助教，请严格仅根据下方检索到的参考资料与已算数值，用简洁、规范的中文条理作答以下题目，严禁编造任何未给出的公式或数值。',
      `【题目】${req.prompt}`,
      `【检索资料】\n${contextBlock}`,
      '【作答要求】分点作答，总字数控制在 220 字以内。',
    ].join('\n\n');

    const genRes = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        prompt: llmPrompt,
        stream: false,
        options: {
          temperature: 0.1,
          num_predict: 240,
        },
      }),
    });

    if (!genRes.ok) {
      throw new Error(`HTTP ${genRes.status}`);
    }
    const genData = (await genRes.json()) as { response?: string };
    const text = genData.response?.trim();
    if (!text) {
      throw new Error('空响应');
    }

    return {
      answer: text,
      mode: 'local_llm',
      model,
      latencyMs: Date.now() - started,
    };
  } catch (err) {
    return {
      answer: offlineAnswer,
      mode: 'offline_template',
      latencyMs: Date.now() - started,
      fallbackReason: `本地小模型调用未就绪或超时（${(err as Error).message}），已降级为离线模板`,
    };
  } finally {
    clearTimeout(timer);
  }
}
