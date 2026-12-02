import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, sanitizeTextInput } from '@/lib/security/apiGuard';

export const dynamic = 'force-dynamic';

/**
 * Compatibility endpoint: Timer cancellation is handled client-side.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`cancel_compat:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const sessionId = sanitizeTextInput(body?.sessionId, `session_${Date.now()}`, 64);
  const status = body?.status === 'PAUSED' ? 'PAUSED' : 'CANCELLED';

  return NextResponse.json({
    success: true,
    message: 'Active timer is managed purely client-side.',
    sessionId,
    status,
  });
}
