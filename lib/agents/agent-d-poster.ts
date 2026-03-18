import { generateText } from 'ai';
import { model } from '@/lib/ai/provider';
import { AGENT_D_SYSTEM } from './prompts';

export interface PosterData {
  title: string;
  quote: string;
  stars: number;
  winner: string;
}

export async function runAgentD(report: string): Promise<PosterData> {
  const result = await generateText({
    model,
    system: AGENT_D_SYSTEM,
    prompt: `从以下预测报告中提炼海报文案：\n\n${report}`,
  });

  try {
    const cleaned = result.text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return {
      title: "悬念满满！",
      quote: "足球是圆的，AI 是方的",
      stars: 3,
      winner: "未知",
    };
  }
}
