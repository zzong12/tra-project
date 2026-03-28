/** @vitest-environment node */

import { NextRequest } from 'next/server';

const mockService = vi.hoisted(() => ({
  ensureReliableHeadToHead: vi.fn(),
}));

vi.mock('@/lib/football-data/service', () => mockService);

describe('/api/head-to-head route', () => {
  it('validates required fields', async () => {
    const { POST } = await import('@/app/api/head-to-head/route');
    const res = await POST(new NextRequest('http://localhost/api/head-to-head', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }));

    expect(res.status).toBe(400);
  });

  it('returns synced head-to-head payload', async () => {
    mockService.ensureReliableHeadToHead.mockResolvedValue({
      h2h: {
        totalMatches: 8,
        homeWins: 4,
        draws: 2,
        awayWins: 2,
        lastFiveResults: ['W', 'D', 'L', 'W', 'D'],
        memorableMatch: '经典大战',
        allMatches: [{ date: '2025-11-18', competition: '友谊赛', homeTeam: 'Argentina', awayTeam: 'Brazil', score: '2-1', perspectiveResult: 'W' }],
        isReliable: true,
      },
      dataVersion: 'fifa-ranking+tavily+llm',
      dataSyncedAt: '2026-03-28T00:00:00.000Z',
      refreshed: true,
    });

    const { POST } = await import('@/app/api/head-to-head/route');
    const res = await POST(new NextRequest('http://localhost/api/head-to-head', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ homeTeam: 'Argentina', awayTeam: 'Brazil' }),
    }));

    expect(mockService.ensureReliableHeadToHead).toHaveBeenCalledWith('Argentina', 'Brazil');
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      refreshed: true,
      h2h: {
        totalMatches: 8,
        allMatches: expect.any(Array),
      },
    });
  });

  it('normalizes Chinese team names before syncing', async () => {
    mockService.ensureReliableHeadToHead.mockResolvedValue({
      h2h: {
        totalMatches: 10,
        homeWins: 4,
        draws: 3,
        awayWins: 3,
        lastFiveResults: ['W', 'W', 'D', 'L', 'D'],
        memorableMatch: '阿根廷与巴西的历史强强对话。',
        allMatches: [],
        isReliable: false,
      },
      dataVersion: 'seed',
      dataSyncedAt: '2026-03-28T00:00:00.000Z',
      refreshed: true,
    });

    const { POST } = await import('@/app/api/head-to-head/route');
    const res = await POST(new NextRequest('http://localhost/api/head-to-head', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ homeTeam: '阿根廷', awayTeam: '巴西' }),
    }));

    expect(mockService.ensureReliableHeadToHead).toHaveBeenCalledWith('Argentina', 'Brazil');
    await expect(res.json()).resolves.toMatchObject({
      ok: true,
      homeTeam: 'Argentina',
      awayTeam: 'Brazil',
    });
  });
});
