import { db } from '@/lib/db';
import { predictionUsage } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

const FREE_DAILY_LIMIT = 3;

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getUsageCount(deviceId: string): Promise<number> {
  const today = todayStr();
  const rows = db.select().from(predictionUsage)
    .where(and(
      eq(predictionUsage.deviceId, deviceId),
      eq(predictionUsage.date, today),
    ))
    .all();

  return rows.length > 0 ? rows[0].count : 0;
}

export async function incrementUsage(deviceId: string): Promise<number> {
  const today = todayStr();
  const existing = db.select().from(predictionUsage)
    .where(and(
      eq(predictionUsage.deviceId, deviceId),
      eq(predictionUsage.date, today),
    ))
    .all();

  if (existing.length > 0) {
    const newCount = existing[0].count + 1;
    db.update(predictionUsage)
      .set({ count: newCount })
      .where(eq(predictionUsage.id, existing[0].id))
      .run();
    return newCount;
  } else {
    db.insert(predictionUsage)
      .values({ deviceId, date: today, count: 1 })
      .run();
    return 1;
  }
}

export function isOverFreeLimit(count: number): boolean {
  return count > FREE_DAILY_LIMIT;
}

export { FREE_DAILY_LIMIT };
