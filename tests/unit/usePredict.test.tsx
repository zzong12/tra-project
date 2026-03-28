import { render, screen, waitFor } from '@testing-library/react';
import { usePredict } from '@/hooks/usePredict';

function HookHarness() {
  const { state, startPrediction } = usePredict();

  return (
    <div>
      <button onClick={() => { void startPrediction('Argentina', 'Brazil', 'device-1'); }}>
        start
      </button>
      <div data-testid="phase">{state.phase}</div>
      <div data-testid="prediction">{state.prediction?.predictedWinner ?? ''}</div>
      <div data-testid="resultId">{state.resultId ?? ''}</div>
      <div data-testid="fallback">{String(state.funFallback)}</div>
      <div data-testid="dataVersion">{state.dataVersion}</div>
    </div>
  );
}

function sseResponse(lines: unknown[]) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(line)}\n\n`));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('usePredict', () => {
  it('consumes SSE events and stores the final result', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(sseResponse([
      { phase: 'agent-a', type: 'start' },
      {
        phase: 'agent-a',
        type: 'complete',
        agentAData: {
          homeTeam: { fifaRank: 1, eloRating: 2000, dimensions: { attack: 90, defense: 88, midfield: 89, experience: 86, form: 85 }, keyPlayers: [], allPlayers: [], recentForm: 'WWWWW', style: '控球' },
          awayTeam: { fifaRank: 2, eloRating: 1990, dimensions: { attack: 89, defense: 87, midfield: 88, experience: 85, form: 84 }, keyPlayers: [], allPlayers: [], recentForm: 'WWDWW', style: '反击' },
          h2h: { totalMatches: 10, homeWins: 4, draws: 3, awayWins: 3, lastFiveResults: ['W', 'D', 'L', 'W', 'D'], memorableMatch: '经典对攻战', allMatches: [] },
          verdict: 'ok',
        },
        dataVersion: 'fifa-ranking+seed',
      },
      {
        phase: 'quant',
        type: 'complete',
        prediction: { homeWin: 45, draw: 28, awayWin: 27, confidence: 3.4, homeTeam: 'Argentina', awayTeam: 'Brazil', predictedWinner: 'Argentina', margin: '微弱优势' },
      },
      { phase: 'agent-b', type: 'complete', agentBData: { headline: 'headline', summary: 'summary', reasoningSteps: ['1'], conclusion: 'conclusion', suspicionLevel: 3 }, funFallback: true },
      { phase: 'agent-c', type: 'complete', agentCData: { headline: 'headline', sections: [], goldenQuotes: [], selfRoast: 'roast' }, funFallback: true },
      { phase: 'agent-d', type: 'complete', poster: { title: 'title', quote: 'quote', stars: 3, winner: 'Argentina' }, funFallback: true },
      {
        phase: 'done',
        type: 'complete',
        resultId: 'result-1',
        prediction: { homeWin: 45, draw: 28, awayWin: 27, confidence: 3.4, homeTeam: 'Argentina', awayTeam: 'Brazil', predictedWinner: 'Argentina', margin: '微弱优势' },
        poster: { title: 'title', quote: 'quote', stars: 3, winner: 'Argentina' },
        agentAData: { homeTeam: { fifaRank: 1, eloRating: 2000, dimensions: { attack: 90, defense: 88, midfield: 89, experience: 86, form: 85 }, keyPlayers: [], allPlayers: [], recentForm: 'WWWWW', style: '控球' }, awayTeam: { fifaRank: 2, eloRating: 1990, dimensions: { attack: 89, defense: 87, midfield: 88, experience: 85, form: 84 }, keyPlayers: [], allPlayers: [], recentForm: 'WWDWW', style: '反击' }, h2h: { totalMatches: 10, homeWins: 4, draws: 3, awayWins: 3, lastFiveResults: ['W', 'D', 'L', 'W', 'D'], memorableMatch: '经典对攻战', allMatches: [] }, verdict: 'ok' },
        agentBData: { headline: 'headline', summary: 'summary', reasoningSteps: ['1'], conclusion: 'conclusion', suspicionLevel: 3 },
        agentCData: { headline: 'headline', sections: [], goldenQuotes: [], selfRoast: 'roast' },
        funFallback: true,
        dataVersion: 'fifa-ranking+seed',
      },
    ])));

    render(<HookHarness />);
    screen.getByText('start').click();

    await waitFor(() => expect(screen.getByTestId('phase')).toHaveTextContent('done'));
    expect(screen.getByTestId('prediction')).toHaveTextContent('Argentina');
    expect(screen.getByTestId('resultId')).toHaveTextContent('result-1');
    expect(screen.getByTestId('fallback')).toHaveTextContent('true');
    expect(screen.getByTestId('dataVersion')).toHaveTextContent('fifa-ranking+seed');
  });

  it('moves to error when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    render(<HookHarness />);
    screen.getByText('start').click();

    await waitFor(() => expect(screen.getByTestId('phase')).toHaveTextContent('error'));
  });
});
