import { generateText } from 'ai';
import { model } from '@/lib/ai/provider';
import { AGENT_B_SYSTEM } from './prompts';
import type { AgentBData } from './types';

const FALLBACK: AgentBData = {
  headline: '战术阴谋论者判断',
  summary: '双方近期数据有波动，场面大概率不会一条直线走到底。',
  reasoningSteps: [
    '纸面优势存在，但不代表比赛过程会省心。',
    '一旦中场节奏被打乱，悬念就会重新长出来。',
    '越是大家觉得稳，越容易先出现一点剧情。',
  ],
  conclusion: '这场比赛的结果，仍会被数据与波动共同拉扯。',
  suspicionLevel: 3,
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
