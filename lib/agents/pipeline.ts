import { runAgentA } from './agent-a-data-miner';
import { runAgentB } from './agent-b-conspiracy';
import { runAgentC } from './agent-c-commentator';
import { runAgentD, type PosterData } from './agent-d-poster';
import { predict, type PredictionResult } from '@/lib/prediction/elo-engine';
import type { AgentAData, AgentBData, AgentCData } from './types';

export interface PipelineEvent {
  phase: 'wait' | 'quant' | 'agent-a' | 'agent-b' | 'agent-c' | 'agent-d' | 'done' | 'error';
  type: 'start' | 'chunk' | 'complete';
  data?: string;
  prediction?: PredictionResult;
  poster?: PosterData;
  agentAData?: AgentAData;
  agentBData?: AgentBData;
  agentCData?: AgentCData;
}

export async function* runPipeline(
  homeTeam: string,
  awayTeam: string,
  isNeutral: boolean = true,
): AsyncGenerator<PipelineEvent> {
  try {
    // Phase 1: Agent A — Data Miner (structured JSON)
    yield { phase: 'agent-a', type: 'start' };

    const agentAResult = await runAgentA(homeTeam, awayTeam);
    const agentAData = agentAResult.structured;
    yield { phase: 'agent-a', type: 'complete', agentAData };

    // Quantitative prediction from Agent A's structured data
    const prediction = predict({
      homeTeam,
      awayTeam,
      homeElo: agentAData.homeTeam.eloRating || 1600,
      awayElo: agentAData.awayTeam.eloRating || 1500,
      homeFifaRank: agentAData.homeTeam.fifaRank || 10,
      awayFifaRank: agentAData.awayTeam.fifaRank || 15,
      h2hHomeWins: agentAData.h2h.homeWins || 3,
      h2hDraws: agentAData.h2h.draws || 2,
      h2hAwayWins: agentAData.h2h.awayWins || 3,
      isNeutral,
    });

    yield { phase: 'quant', type: 'complete', prediction };

    const eloSummary = `Elo 模型预测：${homeTeam} 胜率 ${prediction.homeWin}%，平局 ${prediction.draw}%，${awayTeam} 胜率 ${prediction.awayWin}%。预测赢家：${prediction.predictedWinner}（${prediction.margin}）`;

    // Phase 2: Agent B — Conspiracy Theorist (structured JSON)
    yield { phase: 'agent-b', type: 'start' };

    const agentBData = await runAgentB(agentAResult.raw, eloSummary);
    yield { phase: 'agent-b', type: 'complete', agentBData };

    // Phase 3: Agent C — The Roaster (structured JSON)
    yield { phase: 'agent-c', type: 'start' };

    const conspiracyJSON = JSON.stringify(agentBData);
    const agentCData = await runAgentC(agentAResult.raw, conspiracyJSON);
    yield { phase: 'agent-c', type: 'complete', agentCData };

    // Phase 4: Agent D — Poster
    yield { phase: 'agent-d', type: 'start' };

    const agentCTextForPoster = `${agentCData.headline}\n\n${agentCData.sections.map(s => `${s.title}: ${s.content}`).join('\n\n')}\n\n金句: ${agentCData.goldenQuotes.join(' | ')}`;
    const posterData = await runAgentD(agentCTextForPoster);
    yield { phase: 'agent-d', type: 'complete', poster: posterData };

    yield { phase: 'done', type: 'complete', prediction, poster: posterData, agentAData, agentBData, agentCData };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    yield { phase: 'error', type: 'complete', data: message };
  }
}
