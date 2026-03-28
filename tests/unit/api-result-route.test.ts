/** @vitest-environment node */

import { NextRequest } from 'next/server';

const allMock = vi.fn();

vi.mock('@/lib/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          all: allMock,
        }),
      }),
    }),
  },
}));

describe('/api/result/[id] route', () => {
  it('returns 404 for missing result rows', async () => {
    allMock.mockReturnValueOnce([]);
    const { GET } = await import('@/app/api/result/[id]/route');

    const res = await GET(
      new NextRequest('http://localhost/api/result/id-1'),
      { params: Promise.resolve({ id: 'id-1' }) },
    );

    expect(res.status).toBe(404);
  });

  it('returns parsed persisted result payload', async () => {
    allMock.mockReturnValueOnce([{
      id: 'id-1',
      homeTeam: 'Argentina',
      awayTeam: 'Brazil',
      prediction: JSON.stringify({ predictedWinner: 'Argentina' }),
      agentAData: JSON.stringify({ verdict: 'ok' }),
      agentBData: JSON.stringify({ cliffhanger: '...' }),
      agentCData: JSON.stringify({ headline: 'headline' }),
      poster: JSON.stringify({ title: 'title' }),
      funFallback: true,
      dataVersion: 'fifa-ranking+world-football-elo',
      dataSyncedAt: '2026-03-28T00:00:00.000Z',
      createdAt: '2026-03-28T00:00:00.000Z',
    }]);

    const { GET } = await import('@/app/api/result/[id]/route');
    const res = await GET(
      new NextRequest('http://localhost/api/result/id-1'),
      { params: Promise.resolve({ id: 'id-1' }) },
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      id: 'id-1',
      prediction: { predictedWinner: 'Argentina' },
      funFallback: true,
      dataVersion: 'fifa-ranking+world-football-elo',
    });
  });
});
