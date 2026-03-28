/** @vitest-environment node */

import { NextRequest } from 'next/server';

const mockService = vi.hoisted(() => ({
  getSyncRuntimeConfig: vi.fn(),
  runScheduledSync: vi.fn(),
  syncMatchData: vi.fn(),
  syncTeamsData: vi.fn(),
}));

vi.mock('@/lib/football-data/service', () => mockService);

describe('/api/admin/sync route', () => {
  beforeEach(() => {
    mockService.getSyncRuntimeConfig.mockReturnValue({
      sourcePolicy: 'authoritative-first',
      scheduleMode: 'interval',
      intervalMinutes: 60,
      targetTeams: ['Argentina'],
      targetMatches: [{ homeTeam: 'Argentina', awayTeam: 'Brazil' }],
      enableFifaRanking: true,
      enableTavilySupplement: true,
      playerLookupSource: 'hybrid',
      playerLookupCacheHours: 12,
      syncSecret: 'sync-secret',
    });
  });

  it('rejects unauthorized requests', async () => {
    const { GET } = await import('@/app/api/admin/sync/route');
    const req = new NextRequest('http://localhost/api/admin/sync');
    const res = await GET(req);

    expect(res.status).toBe(401);
  });

  it('returns sync runtime config for authorized GET requests', async () => {
    const { GET } = await import('@/app/api/admin/sync/route');
    const req = new NextRequest('http://localhost/api/admin/sync', {
      headers: { authorization: 'Bearer sync-secret' },
    });
    const res = await GET(req);

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      sourcePolicy: 'authoritative-first',
      targetTeams: ['Argentina'],
    });
  });

  it('runs scheduled sync when mode is scheduled', async () => {
    mockService.runScheduledSync.mockResolvedValue({
      executed: true,
      reason: 'due',
      teams: 1,
      matches: 1,
    });

    const { POST } = await import('@/app/api/admin/sync/route');
    const req = new NextRequest('http://localhost/api/admin/sync', {
      method: 'POST',
      headers: {
        authorization: 'Bearer sync-secret',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ mode: 'scheduled' }),
    });
    const res = await POST(req);

    expect(mockService.runScheduledSync).toHaveBeenCalledWith(false);
    await expect(res.json()).resolves.toMatchObject({ mode: 'scheduled', executed: true });
  });

  it('runs match sync when homeTeam and awayTeam are provided', async () => {
    mockService.syncMatchData.mockResolvedValue({
      dataVersion: 'fifa-ranking+world-football-elo',
      dataSyncedAt: '2026-03-28T00:00:00.000Z',
    });

    const { POST } = await import('@/app/api/admin/sync/route');
    const req = new NextRequest('http://localhost/api/admin/sync', {
      method: 'POST',
      headers: {
        authorization: 'Bearer sync-secret',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ homeTeam: 'Argentina', awayTeam: 'Brazil' }),
    });
    const res = await POST(req);

    expect(mockService.syncMatchData).toHaveBeenCalledWith('Argentina', 'Brazil');
    await expect(res.json()).resolves.toMatchObject({ mode: 'match', homeTeam: 'Argentina', awayTeam: 'Brazil' });
  });
});
