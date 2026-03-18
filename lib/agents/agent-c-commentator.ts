import { generateText } from 'ai';
import { model } from '@/lib/ai/provider';
import { AGENT_C_SYSTEM } from './prompts';
import type { AgentCData } from './types';

const FALLBACK: AgentCData = {
  headline: '《悬念满满！两支强队即将上演世纪对决》',
  sections: [
    { title: '实力分析', content: '两队实力接近，都有夺冠实力。', type: 'analysis' },
    { title: '预言家的终极预测', content: '这场比赛...谁赢都不奇怪！', type: 'verdict' },
  ],
  goldenQuotes: ['足球是圆的，AI是方的', '预测翻车？那是AI的人设', '数据不会骗人，但会糊弄人'],
  selfRoast: '本AI历史预测准确率51%，比抛硬币强了整整1个百分点',
};

export async function runAgentC(dataReport: string, conspiracy: string): Promise<AgentCData> {
  const result = await generateText({
    model,
    system: AGENT_C_SYSTEM,
    prompt: `数据搬运工的枯燥报告：
${dataReport}

阴谋论者的疯狂解读：
${conspiracy}

现在轮到你了！请输出最终的毒舌预测报告。记住，你是整个节目的灵魂，要让读者笑出声！`,
  });

  try {
    const cleaned = result.text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return FALLBACK;
  }
}
