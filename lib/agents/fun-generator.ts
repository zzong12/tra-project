import { generateText } from 'ai';
import { model } from '@/lib/ai/provider';
import type { AgentAData, AgentBData, AgentCData } from './types';
import type { PredictionResult } from '@/lib/prediction/elo-engine';
import type { PosterData } from './agent-d-poster';

export interface FunBundle {
  agentBData: AgentBData;
  agentCData: AgentCData;
  poster: PosterData;
  fallbackUsed: boolean;
}

function buildTeamAngle(teamName: string, profile: AgentAData['homeTeam']): string {
  const player = profile.keyPlayers[0];
  const playerLine = player ? `${player.nameCn}${player.statusText ? `这段时间${player.statusText}` : ''}` : '头牌球员状态信息有限';
  return `${teamName}当前更像${profile.style}路线，近况 ${profile.recentForm || '未知'}，${playerLine}。`;
}

function buildFallback(homeTeam: string, awayTeam: string, prediction: PredictionResult): FunBundle {
  const targetTeam = prediction.predictedWinner === homeTeam ? awayTeam : homeTeam;

  return {
    fallbackUsed: true,
    agentBData: {
      headline: '战术阴谋论者判断',
      summary: `${prediction.predictedWinner}基本盘更稳，但这类强强对话通常不会按最省事的剧本走。`,
      reasoningSteps: [
        `纸面评分和近期走势都更偏向 ${prediction.predictedWinner}，优势主要来自整体稳定性。`,
        `${targetTeam} 仍有一段能把比赛搅乱的窗口，尤其在节奏突然提速时。`,
      ],
      conclusion: `${prediction.predictedWinner}仍是首选，但更像“有惊无险”而不是轻松碾压。`,
      suspicionLevel: 4,
    },
    agentCData: {
      headline: `《${prediction.predictedWinner}更稳，但别急着开香槟》`,
      sections: [
        { title: '场面主线', content: `${prediction.predictedWinner}更像能把比赛握在手里的那边，但领先不代表全程体面。`, type: 'analysis' },
        { title: '节目效果', content: `${targetTeam}最擅长在你准备截图庆祝时突然整一波，让弹幕统一改口“这球不对劲”。`, type: 'roast', targetTeam: prediction.predictedWinner === homeTeam ? 'away' : 'home' },
      ],
      goldenQuotes: ['稳，但别提前庆祝'],
      selfRoast: '本AI历史预测准确率51%，比抛硬币强了整整1个百分点，但翻车时依然很有节目效果',
    },
    poster: {
      title: `${prediction.predictedWinner}稍占上风`,
      quote: '看着更稳，踢着未必',
      stars: Math.round(prediction.confidence),
      winner: prediction.predictedWinner,
    },
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
    promise.then((value) => {
      clearTimeout(timer);
      resolve(value);
    }).catch((error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

export async function generateFunBundle(
  homeTeam: string,
  awayTeam: string,
  agentAData: AgentAData,
  prediction: PredictionResult,
): Promise<FunBundle> {
  const fallback = buildFallback(homeTeam, awayTeam, prediction);
  const compactInput = JSON.stringify({
    homeTeam,
    awayTeam,
    prediction,
    homeAngle: buildTeamAngle(homeTeam, agentAData.homeTeam),
    awayAngle: buildTeamAngle(awayTeam, agentAData.awayTeam),
    h2h: agentAData.h2h.memorableMatch,
    verdict: agentAData.verdict,
  });
  const systemPrompt = [
    '你是“世界杯嘴替”的娱乐包装器。根据输入同时产出 3 份 JSON 数据：战术阴谋论者分析、毒舌解说、海报文案。不要输出任何额外文字。',
    '{',
    '  "agentBData": {',
    '    "headline": string,',
    '    "summary": string,',
    '    "reasoningSteps": [string],',
    '    "conclusion": string,',
    '    "suspicionLevel": 1',
    '  },',
    '  "agentCData": {',
    '    "headline": string,',
    '    "sections": [{ "title": string, "content": string, "type": "roast|hype|analysis|verdict", "targetTeam": "home|away" }],',
    '    "goldenQuotes": [string],',
    '    "selfRoast": string',
    '  },',
    '  "poster": {',
    '    "title": string,',
    '    "quote": string,',
    '    "stars": number,',
    '    "winner": string',
    '  }',
    '}',
    '',
    '要求：',
    '- 结果页整体更短，适合手机快速阅读',
    '- 内容风格是“偏专业趣味”，先结论后理由，有梗但别胡闹',
    '- 只能引用输入里已经给出的球队、球员、近况、交锋信息，不要凭空造事实',
    '- agentBData 必须有条理、有结论，不要拆成多张卡片',
    '- reasoningSteps 最多 2 条，每条 1 句',
    '- sections 只给 2 条，段落尽量短，每条不超过 32 字',
    '- goldenQuotes 只给 1 条，且不超过 14 字',
    '- poster.quote 不超过 20 字',
  ].join('\n');

  try {
    const result = await withTimeout(generateText({
      model,
      system: systemPrompt,
      prompt: `请基于以下输入生成节目包装 JSON：\n${compactInput}`,
    }), 3500);

    const cleaned = result.text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned) as Omit<FunBundle, 'fallbackUsed'>;
    return {
      fallbackUsed: false,
      agentBData: parsed.agentBData ?? fallback.agentBData,
      agentCData: parsed.agentCData ?? fallback.agentCData,
      poster: parsed.poster ?? fallback.poster,
    };
  } catch {
    return fallback;
  }
}
