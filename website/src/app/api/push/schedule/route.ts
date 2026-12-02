import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, sanitizeTextInput } from '@/lib/security/apiGuard';

export const dynamic = 'force-dynamic';

/**
 * Compatibility endpoint: Timer phase transitions are handled client-side.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`sched_compat:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const sessionId = sanitizeTextInput(body?.sessionId, `session_${Date.now()}`, 64);
  const scheduleToken = `token_${Date.now()}`;
  const scheduledCount = Array.isArray(body?.events) ? Math.min(body.events.length, 50) : 0;

  return NextResponse.json({
    success: true,
    message: 'Active timer transitions are managed purely client-side via TimerEngine. Web Push is reserved for daily practice reminders.',
    sessionId,
    scheduleToken,
    scheduledCount,
  });
}
