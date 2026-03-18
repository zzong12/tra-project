import { generateText } from 'ai';
import { model } from '@/lib/ai/provider';
import { AGENT_B_SYSTEM } from './prompts';
import type { AgentBData } from './types';

const FALLBACK: AgentBData = {
  conspiracies: [
    { id: 1, title: '数据异常！', content: '双方近期数据出现诡异波动...', suspicionLevel: 3, emoji: '🔍', tag: '数据异常' },
  ],
  mysticFactors: [
    { label: '球衣风水', emoji: '👕', favorTeam: 'neutral' },
  ],
  cliffhanger: '但真正的悬念，或许要等到开场哨响的那一刻...',
  dramaticVerdict: '这场比赛的结果，早已被某种不可言说的力量注定。',
};

export async function runAgentB(dataReport: string, eloSummary: string): Promise<AgentBData> {
  const result = await generateText({
    model,
    system: AGENT_B_SYSTEM,
    prompt: `以下是数据搬运工整理的报告：

${dataReport}

以下是 Elo 模型的量化预测：
${eloSummary}

请基于以上信息，进行你的"深度解读"。记住，越离谱越好，但要建立在数据基础上。`,
  });

  try {
    const cleaned = result.text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return FALLBACK;
  }
}
