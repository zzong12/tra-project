import { generateText } from 'ai';
import { model } from '@/lib/ai/provider';
import { AGENT_A_SYSTEM } from './prompts';
import type { AgentAData } from './types';

async function tavilySearchDirect(query: string): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return `[搜索失败：未配置 TAVILY_API_KEY]`;

  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: 'basic',
        max_results: 5,
        include_answer: true,
      }),
    });
    const data = await res.json();
    let text = '';
    if (data.answer) text += `摘要: ${data.answer}\n\n`;
    if (data.results) {
      for (const r of data.results.slice(0, 3)) {
        text += `- ${r.title}: ${r.content?.slice(0, 200) || ''}\n`;
      }
    }
    return text || '[未找到相关结果]';
  } catch {
    return '[搜索请求失败]';
  }
}

const FALLBACK: AgentAData = {
  homeTeam: {
    fifaRank: 10, eloRating: 1700,
    dimensions: { attack: 75, defense: 70, midfield: 72, experience: 68, form: 70 },
    keyPlayers: [
      { name: 'Player A', nameCn: '球员A', position: '前锋', status: 'normal', statusText: '状态平稳', highlight: '队内核心' },
    ],
    recentForm: '3胜1平1负', style: '攻守兼备',
  },
  awayTeam: {
    fifaRank: 15, eloRating: 1650,
    dimensions: { attack: 70, defense: 72, midfield: 68, experience: 65, form: 68 },
    keyPlayers: [
      { name: 'Player B', nameCn: '球员B', position: '中场', status: 'normal', statusText: '状态平稳', highlight: '队内核心' },
    ],
    recentForm: '2胜2平1负', style: '防守反击',
  },
  h2h: {
    totalMatches: 10, homeWins: 4, draws: 3, awayWins: 3,
    lastFiveResults: ['W', 'D', 'L', 'W', 'D'],
    memorableMatch: '双方历史交锋激烈',
  },
  verdict: '以上数据仅供参考，本搬运工不对任何数据偏差负责。',
};

export async function runAgentA(homeTeam: string, awayTeam: string): Promise<{ structured: AgentAData; raw: string }> {
  const [searchH2H, searchPlayers, searchRanking] = await Promise.all([
    tavilySearchDirect(`${homeTeam} vs ${awayTeam} head to head history FIFA football`),
    tavilySearchDirect(`${homeTeam} ${awayTeam} key players 2026 World Cup squad news`),
    tavilySearchDirect(`${homeTeam} ${awayTeam} FIFA ranking 2026 Elo rating football`),
  ]);

  const searchContext = `
=== 历史交锋和球队数据 ===
${searchH2H}

=== 关键球员和最新新闻 ===
${searchPlayers}

=== FIFA排名和Elo评分 ===
${searchRanking}
`;

  const result = await generateText({
    model,
    system: AGENT_A_SYSTEM,
    prompt: `请基于以下搜索结果，整理"${homeTeam}"对阵"${awayTeam}"的比赛数据报告：\n${searchContext}`,
  });

  try {
    const cleaned = result.text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    const parsed: AgentAData = JSON.parse(cleaned);
    return { structured: parsed, raw: result.text };
  } catch {
    return { structured: FALLBACK, raw: result.text };
  }
}
