import { generateFunBundle, type FunBundle } from './fun-generator';
import { predict, type PredictionResult } from '@/lib/prediction/elo-engine';
import type { AgentAData, AgentBData, AgentCData } from './types';
import { getLocalMatchData } from '@/lib/football-data/service';

export interface PipelineEvent {
  phase: 'wait' | 'agent-a' | 'quant' | 'agent-b' | 'agent-c' | 'agent-d' | 'done' | 'error';
  type: 'start' | 'chunk' | 'complete';
  data?: string;
  prediction?: PredictionResult;
  poster?: FunBundle['poster'];
  agentAData?: AgentAData;
  agentBData?: AgentBData;
  agentCData?: AgentCData;
  funFallback?: boolean;
  dataVersion?: string;
  dataSyncedAt?: string | null;
}

export async function* runPipeline(
  homeTeam: string,
  awayTeam: string,
  isNeutral: boolean = true,
): AsyncGenerator<PipelineEvent> {
  try {
    yield { phase: 'agent-a', type: 'start' };

    const local = getLocalMatchData(homeTeam, awayTeam);
    yield {
      phase: 'agent-a',
      type: 'complete',
      agentAData: local.agentAData,
      dataVersion: local.dataVersion,
      dataSyncedAt: local.dataSyncedAt,
    };

    const prediction = predict({
      homeTeam,
      awayTeam,
      homeElo: local.agentAData.homeTeam.eloRating || 1600,
      awayElo: local.agentAData.awayTeam.eloRating || 1500,
      homeFifaRank: local.agentAData.homeTeam.fifaRank || 10,
      awayFifaRank: local.agentAData.awayTeam.fifaRank || 15,
      h2hHomeWins: local.agentAData.h2h.homeWins || 0,
      h2hDraws: local.agentAData.h2h.draws || 0,
      h2hAwayWins: local.agentAData.h2h.awayWins || 0,
      isNeutral,
    });

    yield { phase: 'quant', type: 'complete', prediction };

    yield { phase: 'agent-b', type: 'start', data: '趣味解说生成中' };
    const fun = await generateFunBundle(homeTeam, awayTeam, local.agentAData, prediction);

    yield { phase: 'agent-b', type: 'complete', agentBData: fun.agentBData, funFallback: fun.fallbackUsed };
    yield { phase: 'agent-c', type: 'complete', agentCData: fun.agentCData, funFallback: fun.fallbackUsed };
    yield { phase: 'agent-d', type: 'complete', poster: fun.poster, funFallback: fun.fallbackUsed };
    yield {
      phase: 'done',
      type: 'complete',
      prediction,
      poster: fun.poster,
      agentAData: local.agentAData,
      agentBData: fun.agentBData,
      agentCData: fun.agentCData,
      funFallback: fun.fallbackUsed,
      dataVersion: local.dataVersion,
      dataSyncedAt: local.dataSyncedAt,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    yield { phase: 'error', type: 'complete', data: message };
  }
}
