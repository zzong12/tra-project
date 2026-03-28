import { getFootballSyncConfig } from '@/lib/football-data/config';

describe('getFootballSyncConfig', () => {
  it('parses env-driven sync configuration', () => {
    vi.stubEnv('DATA_SYNC_SOURCE_POLICY', 'hybrid');
    vi.stubEnv('DATA_SYNC_SCHEDULE_MODE', 'interval');
    vi.stubEnv('DATA_SYNC_INTERVAL_MINUTES', '90');
    vi.stubEnv('DATA_SYNC_TARGET_TEAMS', 'Argentina, Brazil , Japan');
    vi.stubEnv('DATA_SYNC_TARGET_MATCHES', 'Argentina:Brazil;France:England');
    vi.stubEnv('DATA_SYNC_ENABLE_FIFA_RANKING', 'false');
    vi.stubEnv('DATA_SYNC_ENABLE_TAVILY_SUPPLEMENT', 'true');
    vi.stubEnv('DATA_SYNC_RANKING_SOURCE', 'seed');
    vi.stubEnv('DATA_SYNC_ELO_SOURCE', 'seed');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_SOURCE', 'local-db');
    vi.stubEnv('DATA_SYNC_PLAYER_LOOKUP_CACHE_HOURS', '6');
    vi.stubEnv('SYNC_SECRET', 'secret-token');

    expect(getFootballSyncConfig()).toEqual({
      sourcePolicy: 'hybrid',
      scheduleMode: 'interval',
      intervalMinutes: 90,
      targetTeams: ['Argentina', 'Brazil', 'Japan'],
      targetMatches: [
        { homeTeam: 'Argentina', awayTeam: 'Brazil' },
        { homeTeam: 'France', awayTeam: 'England' },
      ],
      enableFifaRanking: false,
      enableTavilySupplement: true,
      rankingSource: 'seed',
      eloSource: 'seed',
      playerLookupSource: 'local-db',
      playerLookupCacheHours: 6,
      syncSecret: 'secret-token',
    });
  });

  it('falls back to defaults when env values are missing or invalid', () => {
    vi.stubEnv('DATA_SYNC_SOURCE_POLICY', '');
    vi.stubEnv('DATA_SYNC_SCHEDULE_MODE', '');
    vi.stubEnv('DATA_SYNC_INTERVAL_MINUTES', '-1');
    vi.stubEnv('DATA_SYNC_TARGET_TEAMS', '');
    vi.stubEnv('DATA_SYNC_TARGET_MATCHES', 'bad-format');

    const config = getFootballSyncConfig();
    expect(config.sourcePolicy).toBe('authoritative-first');
    expect(config.scheduleMode).toBe('manual');
    expect(config.intervalMinutes).toBe(720);
    expect(config.targetTeams).toEqual([]);
    expect(config.targetMatches).toEqual([]);
    expect(config.rankingSource).toBe('fifa');
    expect(config.eloSource).toBe('world-football-elo');
    expect(config.playerLookupSource).toBe('hybrid');
    expect(config.playerLookupCacheHours).toBe(12);
  });
});
