import { NextRequest, NextResponse } from 'next/server';
import { getUsageCount, FREE_DAILY_LIMIT } from '@/lib/quota';

export async function POST(req: NextRequest) {
  const { deviceId } = await req.json();

  if (!deviceId) {
    return NextResponse.json({ error: '缺少设备标识' }, { status: 400 });
  }

  const count = await getUsageCount(deviceId);
  const remaining = Math.max(0, FREE_DAILY_LIMIT - count);

  return NextResponse.json({
    count,
    remaining,
    limit: FREE_DAILY_LIMIT,
    isOverLimit: count >= FREE_DAILY_LIMIT,
  });
}
