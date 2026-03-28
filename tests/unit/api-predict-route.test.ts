/** @vitest-environment node */

import { NextRequest } from 'next/server';

const mockPipeline = vi.hoisted(() => ({
  runPipeline: vi.fn(),
}));

const mockQuota = vi.hoisted(() => ({
  getUsageCount: vi.fn(),
  incrementUsage: vi.fn(),
  isOverFreeLimit: vi.fn(),
}));

const runInsert = vi.fn();

vi.mock('@/lib/agents/pipeline', () => mockPipeline);
vi.mock('@/lib/quota', () => mockQuota);
vi.mock('@/lib/db', () => ({
  db: {
    insert: () => ({
      values: () => ({
        run: runInsert,
      }),
    }),
  },
}));

describe('/api/predict route', () => {
  beforeEach(() => {
    mockQuota.getUsageCount.mockResolvedValue(0);
    mockQuota.incrementUsage.mockResolvedValue(1);
    mockQuota.isOverFreeLimit.mockReturnValue(false);
    runInsert.mockClear();
  });

  it('validates required payload fields', async () => {
    const { POST } = await import('@/app/api/predict/route');

    const missingTeams = await POST(new NextRequest('http://localhost/api/predict', {
      method: 'POST',
      body: JSON.stringify({ deviceId: 'd-1' }),
      headers: { 'content-type': 'application/json' },
    }));
    expect(missingTeams.status).toBe(400);

    const missingDevice = await POST(new NextRequest('http://localhost/api/predict', {
      method: 'POST',
      body: JSON.stringify({ homeTeam: 'Argentina', awayTeam: 'Brazil' }),
      headers: { 'content-type': 'application/json' },
    }));
    expect(missingDevice.status).toBe(400);
  });

  it('streams pipeline events and persists the final result', async () => {
    mockPipeline.runPipeline.mockImplementation(async function* () {
      yield { phase: 'agent-a', type: 'start' };
      yield {
        phase: 'done',
        type: 'complete',
        prediction: { homeWin: 45, draw: 28, awayWin: 27, confidence: 3, homeTeam: 'Argentina', awayTeam: 'Brazil', predictedWinner: 'Argentina', margin: '微弱优势' },
        poster: { title: 'title', quote: 'quote', stars: 3, winner: 'Argentina' },
        agentAData: { homeTeam: { fifaRank: 1, eloRating: 2000, dimensions: { attack: 90, defense: 88, midfield: 89, experience: 86, form: 85 }, keyPlayers: [], allPlayers: [], recentForm: 'WWWWW', style: '控球' }, awayTeam: { fifaRank: 2, eloRating: 1990, dimensions: { attack: 89, defense: 87, midfield: 88, experience: 85, form: 84 }, keyPlayers: [], allPlayers: [], recentForm: 'WWDWW', style: '反击' }, h2h: { totalMatches: 10, homeWins: 4, draws: 3, awayWins: 3, lastFiveResults: ['W', 'D', 'L', 'W', 'D'], memorableMatch: '经典对攻战', allMatches: [] }, verdict: 'ok' },
        agentBData: { headline: 'headline', summary: 'summary', reasoningSteps: ['1'], conclusion: 'conclusion', suspicionLevel: 3 },
        agentCData: { headline: 'headline', sections: [], goldenQuotes: [], selfRoast: 'roast' },
        dataVersion: 'fifa-ranking+seed',
        dataSyncedAt: '2026-03-28T00:00:00.000Z',
      };
    });

    const { POST } = await import('@/app/api/predict/route');
    const res = await POST(new NextRequest('http://localhost/api/predict', {
      method: 'POST',
      body: JSON.stringify({ homeTeam: 'Argentina', awayTeam: 'Brazil', deviceId: 'd-1' }),
      headers: { 'content-type': 'application/json' },
    }));

    const text = await res.text();
    expect(res.status).toBe(200);
    expect(runInsert).toHaveBeenCalled();
    expect(text).toContain('"phase":"agent-a"');
    expect(text).toContain('"phase":"done"');
    expect(text).toContain('"resultId"');
  });
});
