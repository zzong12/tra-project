import { NextRequest } from 'next/server';
import { resolveTeamName } from '@/data/teams-list';
import { ensureReliableHeadToHead } from '@/lib/football-data/service';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const homeTeam = typeof body.homeTeam === 'string' ? body.homeTeam.trim() : '';
  const awayTeam = typeof body.awayTeam === 'string' ? body.awayTeam.trim() : '';
  const canonicalHomeTeam = resolveTeamName(homeTeam);
  const canonicalAwayTeam = resolveTeamName(awayTeam);

  if (!homeTeam || !awayTeam) {
    return Response.json({ error: '缺少对阵信息' }, { status: 400 });
  }
  if (!canonicalHomeTeam || !canonicalAwayTeam) {
    return Response.json({ error: '存在无法识别的球队名称' }, { status: 400 });
  }

  try {
    const result = await ensureReliableHeadToHead(canonicalHomeTeam, canonicalAwayTeam);
    return Response.json({
      ok: true,
      homeTeam: canonicalHomeTeam,
      awayTeam: canonicalAwayTeam,
      h2h: result.h2h,
      dataVersion: result.dataVersion,
      dataSyncedAt: result.dataSyncedAt,
      refreshed: result.refreshed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '交锋数据同步失败';
    return Response.json({ error: message }, { status: 500 });
  }
}
