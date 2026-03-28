import { randomUUID } from 'crypto';
import { NextRequest } from 'next/server';
import { runPipeline, type PipelineEvent } from '@/lib/agents/pipeline';
import { incrementUsage, getUsageCount, isOverFreeLimit } from '@/lib/quota';
import { db } from '@/lib/db';
import { predictionResults } from '@/lib/db/schema';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { homeTeam, awayTeam, deviceId, isNeutral = true } = body;

  if (!homeTeam || !awayTeam) {
    return new Response(JSON.stringify({ error: '请选择两支球队' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!deviceId) {
    return new Response(JSON.stringify({ error: '缺少设备标识' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const count = await getUsageCount(deviceId);
  const overLimit = isOverFreeLimit(count);
  await incrementUsage(deviceId);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (overLimit) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            phase: 'wait',
            type: 'start',
            data: `您今天已经是第 ${count + 1} 次求预测了，AI 表示压力很大... 正在启动备用预测引擎 🔧`,
          })}\n\n`));
        }

        const pipeline = runPipeline(homeTeam, awayTeam, isNeutral);
        let doneEvent: PipelineEvent | null = null;

        for await (const event of pipeline) {
          if (event.phase === 'done') {
            doneEvent = event;
            break;
          }
          const payload = JSON.stringify(event);
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        }

        if (doneEvent && doneEvent.prediction && doneEvent.poster && doneEvent.agentAData && doneEvent.agentBData && doneEvent.agentCData) {
          const resultId = randomUUID();
          try {
            db.insert(predictionResults).values({
              id: resultId,
              homeTeam,
              awayTeam,
              prediction: JSON.stringify(doneEvent.prediction),
              agentAData: JSON.stringify(doneEvent.agentAData),
              agentBData: JSON.stringify(doneEvent.agentBData),
              agentCData: JSON.stringify(doneEvent.agentCData),
              poster: JSON.stringify(doneEvent.poster),
              funFallback: doneEvent.funFallback ?? false,
              dataVersion: doneEvent.dataVersion ?? 'seed-v1',
              dataSyncedAt: doneEvent.dataSyncedAt ?? null,
            }).run();

            const enriched = { ...doneEvent, resultId };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(enriched)}\n\n`));
          } catch {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(doneEvent)}\n\n`));
          }
        } else if (doneEvent) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(doneEvent)}\n\n`));
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Pipeline failed';
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({
          phase: 'error',
          type: 'complete',
          data: message,
        })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Usage-Count': String(count + 1),
    },
  });
}
