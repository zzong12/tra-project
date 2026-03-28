import {
  mergeAuthoritativeTeamProfile,
  parseEloRatingFromHtml,
  parseFifaRankingFromHtml,
  resolveTeamSyncFacts,
} from '@/lib/football-data/sources';

describe('football data sources', () => {
  it('parses FIFA ranking HTML snippets', () => {
    const html = '<section><h3>Current rank</h3><span>12th</span></section>';
    expect(parseFifaRankingFromHtml(html)).toBe(12);
  });

  it('parses Elo rating HTML snippets', () => {
    const html = '<div>World Football Elo Ratings</div><div>Elo rating</div><strong>1987</strong>';
    expect(parseEloRatingFromHtml(html)).toBe(1987);
  });

  it('resolves team facts from multiple providers', async () => {
    vi.stubEnv('DATA_SYNC_SOURCE_POLICY', 'authoritative-first');
    vi.stubEnv('DATA_SYNC_ENABLE_FIFA_RANKING', 'true');

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('<div>Current rank <strong>8th</strong></div>', { status: 200 }))
      .mockResolvedValueOnce(new Response('<div>Elo rating <strong>2011</strong></div>', { status: 200 }));

    vi.stubGlobal('fetch', fetchMock);

    await expect(resolveTeamSyncFacts('Brazil')).resolves.toEqual({
      fifaRank: { value: 8, source: 'fifa-ranking' },
      eloRating: { value: 2011, source: 'world-football-elo' },
    });
  });

  it('merges authoritative facts without dropping existing profile data', () => {
    const merged = mergeAuthoritativeTeamProfile({
      fifaRank: 10,
      eloRating: 1900,
      dimensions: { attack: 80, defense: 79, midfield: 81, experience: 83, form: 77 },
      keyPlayers: [],
      recentForm: 'WWDLW',
      style: '控球',
    }, {
      fifaRank: { value: 3, source: 'fifa-ranking' },
      eloRating: { value: 2044, source: 'world-football-elo' },
    });

    expect(merged.profile.fifaRank).toBe(3);
    expect(merged.profile.eloRating).toBe(2044);
    expect(merged.profile.style).toBe('控球');
    expect(merged.sources).toEqual(['fifa-ranking', 'world-football-elo']);
  });
});
