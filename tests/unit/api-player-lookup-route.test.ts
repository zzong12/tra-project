/** @vitest-environment node */

import { NextRequest } from 'next/server';

function tempDbPath(label: string) {
  return `/tmp/tra-player-lookup-${label}-${Date.now()}.db`;
}

async function seedReliablePlayer(dbPath: string) {
  vi.resetModules();
  vi.stubEnv('APP_DB_PATH', dbPath);
  const { db } = await import('@/lib/db');
  const { footballTeams, teamSnapshots, playerSnapshots } = await import('@/lib/db/schema');

  db.insert(footballTeams).values({
    name: 'Argentina',
    nameCn: '阿根廷',
    flag: '🇦🇷',
    confederation: 'CONMEBOL',
    qualificationStatus: 'candidate',
    source: 'fifa-ranking+world-football-elo',
    syncedAt: '2026-03-28T00:00:00.000Z',
  }).run();

  db.insert(teamSnapshots).values({
    teamName: 'Argentina',
    fifaRank: 1,
    eloRating: 2100,
    attack: 90,
    defense: 88,
    midfield: 89,
    experience: 86,
    form: 85,
    recentForm: 'WWWWW',
    style: '控球',
    source: 'fifa-ranking+world-football-elo',
    updatedAt: '2026-03-28T00:00:00.000Z',
  }).run();

  db.insert(playerSnapshots).values({
    teamName: 'Argentina',
    name: 'Lionel Messi',
    nameCn: '梅西',
    position: '前锋',
    status: 'normal',
    statusText: '近况稳定，国家队节奏仍围绕他展开',
    highlight: '前场核心',
    source: 'tavily+llm',
    updatedAt: '2026-03-28T00:00:00.000Z',
  }).run();
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('/api/player-lookup route', () => {
  it('validates required fields', async () => {
    vi.resetModules();
    vi.stubEnv('APP_DB_PATH', tempDbPath('required'));

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    }));

    expect(res.status).toBe(400);
  });

  it('returns Tavily search data before local fallback in hybrid mode', async () => {
    const dbPath = tempDbPath('local');
    await seedReliablePlayer(dbPath);
    vi.stubEnv('TAVILY_API_KEY', 'test-key');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'hybrid');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        answer: '搜索摘要：梅西最近在国家队状态稳定。',
        results: [{ title: 'Tavily result', url: 'https://example.com/messi' }],
      }),
    }) as typeof fetch);

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName: 'Lionel Messi', teamName: 'Argentina', searchKeywords: ['Messi'] }),
    }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      playerName: 'Lionel Messi',
      teamName: 'Argentina',
      hasSummary: true,
      dataSource: 'search-live',
      summary: '搜索摘要：梅西最近在国家队状态稳定。',
      queryText: expect.stringContaining('Lionel Messi'),
      searchUrl: expect.stringContaining('https://www.bing.com/search?q='),
    });
  });

  it('normalizes Chinese team names for player lookup', async () => {
    const dbPath = tempDbPath('local-cn');
    await seedReliablePlayer(dbPath);
    vi.stubEnv('TAVILY_API_KEY', '');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'hybrid');

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName: 'Lionel Messi', teamName: '阿根廷', searchKeywords: ['Messi'] }),
    }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      playerName: 'Lionel Messi',
      teamName: 'Argentina',
      hasSummary: true,
      dataSource: 'local-db-fallback',
    });
  });

  it('falls back to local snapshot when Tavily is unavailable in hybrid mode', async () => {
    const dbPath = tempDbPath('local-fallback');
    await seedReliablePlayer(dbPath);
    vi.stubEnv('TAVILY_API_KEY', 'test-key');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'hybrid');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')) as typeof fetch);

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName: 'Lionel Messi', teamName: 'Argentina', searchKeywords: ['Messi'] }),
    }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      playerName: 'Lionel Messi',
      teamName: 'Argentina',
      hasSummary: true,
      dataSource: 'local-db-fallback',
    });
  });

  it('returns a structured local miss when local-db mode has no player snapshot', async () => {
    const dbPath = tempDbPath('miss');
    await seedReliablePlayer(dbPath);
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'local-db');
    vi.stubEnv('TAVILY_API_KEY', '');

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName: 'Unknown Player', teamName: 'Argentina' }),
    }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      playerName: 'Unknown Player',
      teamName: 'Argentina',
      hasSummary: false,
      dataSource: 'local-db-miss',
    });
  });

  it('returns cached search data when local snapshot is unavailable', async () => {
    const dbPath = tempDbPath('cached');
    vi.resetModules();
    vi.stubEnv('APP_DB_PATH', dbPath);
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'hybrid');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_CACHE_HOURS', '48');
    vi.stubEnv('TAVILY_API_KEY', '');

    const { db } = await import('@/lib/db');
    const { playerLookupCache } = await import('@/lib/db/schema');
    db.insert(playerLookupCache).values({
      cacheKey: 'Brazil::viniciusjunior',
      teamName: 'Brazil',
      playerName: 'Vinicius Junior',
      summary: '缓存里的近况摘要',
      sourcesJson: JSON.stringify([{ title: '缓存来源', url: 'https://example.com' }]),
      queryText: 'Vinicius Junior Brazil recent form',
      searchUrl: 'https://www.bing.com/search?q=Vinicius',
      source: 'search-cache+tavily',
      updatedAt: '2026-03-28T00:00:00.000Z',
    }).run();

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName: 'Vinicius Junior', teamName: 'Brazil' }),
    }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      playerName: 'Vinicius Junior',
      teamName: 'Brazil',
      summary: '缓存里的近况摘要',
      dataSource: 'search-cache',
      snapshotUpdatedAt: '2026-03-28T00:00:00.000Z',
    });
  });

  it('ignores expired cached search data', async () => {
    const dbPath = tempDbPath('expired-cache');
    vi.resetModules();
    vi.stubEnv('APP_DB_PATH', dbPath);
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'hybrid');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_CACHE_HOURS', '1');
    vi.stubEnv('TAVILY_API_KEY', '');

    const { db } = await import('@/lib/db');
    const { playerLookupCache } = await import('@/lib/db/schema');
    db.insert(playerLookupCache).values({
      cacheKey: 'Brazil::rodrygo',
      teamName: 'Brazil',
      playerName: 'Rodrygo',
      summary: '过期缓存',
      sourcesJson: JSON.stringify([{ title: '旧缓存' }]),
      queryText: 'Rodrygo Brazil recent form',
      searchUrl: 'https://www.bing.com/search?q=Rodrygo',
      source: 'search-cache+tavily',
      updatedAt: '2020-03-28T00:00:00.000Z',
    }).run();

    const { POST } = await import('@/app/api/player-lookup/route');
    const res = await POST(new NextRequest('http://localhost/api/player-lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerName: 'Rodrygo', teamName: 'Brazil' }),
    }));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({
      playerName: 'Rodrygo',
      teamName: 'Brazil',
      dataSource: 'search-fallback',
    });
  });
});
