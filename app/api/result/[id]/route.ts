import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { predictionResults } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return Response.json({ error: '缺少结果 ID' }, { status: 400 });
  }

  const rows = db.select().from(predictionResults).where(eq(predictionResults.id, id)).all();

  if (rows.length === 0) {
    return Response.json({ error: '预测结果不存在或已过期' }, { status: 404 });
  }

  const row = rows[0];
  return Response.json({
    id: row.id,
    homeTeam: row.homeTeam,
    awayTeam: row.awayTeam,
    prediction: JSON.parse(row.prediction),
    agentAData: JSON.parse(row.agentAData),
    agentBData: JSON.parse(row.agentBData),
    agentCData: JSON.parse(row.agentCData),
    poster: JSON.parse(row.poster),
    funFallback: row.funFallback,
    dataVersion: row.dataVersion,
    dataSyncedAt: row.dataSyncedAt,
    createdAt: row.createdAt,
  });
}
