import { render, screen } from '@testing-library/react';
import PredictPage from '@/app/predict/page';

const push = vi.fn();
const stateRef = {
  state: {
    phase: 'done',
    resultId: 'result-1',
    agentAData: {
      homeTeam: { fifaRank: 1, eloRating: 2000, dimensions: { attack: 90, defense: 88, midfield: 89, experience: 86, form: 85 }, keyPlayers: [], allPlayers: [], recentForm: 'WWWWW', style: '控球' },
      awayTeam: { fifaRank: 2, eloRating: 1990, dimensions: { attack: 88, defense: 86, midfield: 87, experience: 84, form: 83 }, keyPlayers: [], allPlayers: [], recentForm: 'WWDWW', style: '反击' },
      h2h: { totalMatches: 10, homeWins: 4, draws: 3, awayWins: 3, lastFiveResults: ['W', 'D', 'L', 'W', 'D'], memorableMatch: '经典战', allMatches: [] },
      verdict: 'ok',
    },
    agentBData: { headline: 'headline', summary: 'summary', reasoningSteps: ['1'], conclusion: 'conclusion', suspicionLevel: 3 },
    agentCData: { headline: 'headline', sections: [], goldenQuotes: [], selfRoast: 'roast' },
    prediction: { homeWin: 45, draw: 28, awayWin: 27, confidence: 3.4, homeTeam: 'Argentina', awayTeam: 'Brazil', predictedWinner: 'Argentina', margin: '微弱优势' },
    poster: { title: '稳住别浪', quote: '阿根廷稍占上风', stars: 3, winner: 'Argentina' },
    funFallback: true,
    dataVersion: 'fifa-ranking+world-football-elo',
    dataSyncedAt: '2026-03-28T00:00:00.000Z',
    waitMessage: '',
    error: '',
  },
};

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => ({
    get: (key: string) => ({ id: 'result-1', home: null, away: null }[key] ?? null),
  }),
}));

vi.mock('@/hooks/usePredict', () => ({
  usePredict: () => ({
    state: stateRef.state,
    isLoading: false,
    startPrediction: vi.fn(),
    loadResult: vi.fn(),
  }),
}));

vi.mock('@/hooks/useQuota', () => ({
  useQuota: () => ({
    deviceId: 'device-1',
    incrementLocal: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('@/components/MatchVS', () => ({ default: () => <div>match-vs</div> }));
vi.mock('@/components/ProbabilityBar', () => ({ default: () => <div>probability-bar</div> }));
vi.mock('@/components/StarRating', () => ({ default: ({ stars }: { stars: number }) => <div>{stars}-stars</div> }));
vi.mock('@/components/TipCard', () => ({ default: () => <div>tip-card</div> }));
vi.mock('@/components/SharePoster', () => ({ default: () => <div>share-poster</div> }));
vi.mock('@/components/FunWait', () => ({ default: ({ message }: { message: string }) => <div>{message}</div> }));
vi.mock('@/components/Disclaimer', () => ({ default: () => <div>disclaimer</div> }));
vi.mock('@/components/AgentLoadingCard', () => ({ default: ({ title }: { title: string }) => <div>{title}</div> }));
vi.mock('@/components/DataMinerPanel', () => ({ default: () => <div>data-panel</div> }));
vi.mock('@/components/ConspiracyPanel', () => ({ default: () => <div>conspiracy-panel</div> }));
vi.mock('@/components/RoasterPanel', () => ({ default: () => <div>roaster-panel</div> }));

describe('PredictPage', () => {
  it('renders final result view with fallback hint and data version info', async () => {
    render(<PredictPage />);

    expect(await screen.findByText('趣味解说已切到极速兜底文案，核心概率和数据结论不受影响。')).toBeInTheDocument();
    expect(screen.getByText(/fifa-ranking\+world-football-elo/)).toBeInTheDocument();
    expect(screen.getByText('probability-bar')).toBeInTheDocument();
    expect(screen.getByText('share-poster')).toBeInTheDocument();
  });

  it('shows limited-data notice when reliable detail data is unavailable', async () => {
    stateRef.state.agentAData = {
      ...stateRef.state.agentAData,
      hasReliableData: false,
      availabilityNote: '当前对阵尚未同步到可靠快照',
    };

    render(<PredictPage />);
    expect(await screen.findByText('当前只完成了核心概率计算，详细球队、球员和交锋信息仍待同步。')).toBeInTheDocument();

    stateRef.state.agentAData = {
      ...stateRef.state.agentAData,
      hasReliableData: undefined,
      availabilityNote: undefined,
    };
  });
});
