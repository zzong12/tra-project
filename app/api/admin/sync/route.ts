import { NextRequest } from 'next/server';
import {
  getSyncRuntimeConfig,
  runScheduledSync,
  syncMatchData,
  syncTeamsData,
} from '@/lib/football-data/service';

export const runtime = 'nodejs';
export const maxDuration = 120;

function isAuthorized(req: NextRequest): boolean {
  const secret = getSyncRuntimeConfig().syncSecret;
  if (!secret) return false;
  const auth = req.headers.get('authorization');
  return auth === `Bearer ${secret}`;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return Response.json({ error: '未授权' }, { status: 401 });
  }

  const config = getSyncRuntimeConfig();
  return Response.json({
    ok: true,
    sourcePolicy: config.sourcePolicy,
    scheduleMode: config.scheduleMode,
    intervalMinutes: config.intervalMinutes,
    targetTeams: config.targetTeams,
    targetMatches: config.targetMatches,
    enableFifaRanking: config.enableFifaRanking,
    enableTavilySupplement: config.enableTavilySupplement,
    rankingSource: config.rankingSource,
    eloSource: config.eloSource,
    playerLookupSource: config.playerLookupSource,
    playerLookupCacheHours: config.playerLookupCacheHours,
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return Response.json({ error: '未授权' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const mode = typeof body.mode === 'string' ? body.mode : 'manual';
  const teams = Array.isArray(body.teams) ? body.teams.filter((item: unknown): item is string => typeof item === 'string') : [];
  const homeTeam = typeof body.homeTeam === 'string' ? body.homeTeam : '';
  const awayTeam = typeof body.awayTeam === 'string' ? body.awayTeam : '';
  const force = Boolean(body.force);

  if (mode === 'scheduled') {
    const result = await runScheduledSync(force);
    return Response.json({
      ok: true,
      mode: 'scheduled',
      ...result,
    });
  }

  if (homeTeam && awayTeam) {
    const result = await syncMatchData(homeTeam, awayTeam);
    return Response.json({
      ok: true,
      mode: 'match',
      homeTeam,
      awayTeam,
      dataVersion: result.dataVersion,
      dataSyncedAt: result.dataSyncedAt,
    });
  }

  const result = await syncTeamsData(teams);
  return Response.json({
    ok: true,
    mode: 'teams',
    synced: result.synced,
  });
}
