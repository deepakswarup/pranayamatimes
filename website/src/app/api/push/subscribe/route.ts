import { NextRequest, NextResponse } from 'next/server';
import { redis, isUpstashConfigured } from '@/lib/push/config';
import {
  checkRateLimit,
  getClientIp,
  isValidDeviceId,
  isValidPushEndpointUrl,
  sanitizeTextInput,
} from '@/lib/security/apiGuard';
import type { ClientPushSubscription, StoredSubscription } from '@/types/push';

export const dynamic = 'force-dynamic';

function isValidSubscription(sub: unknown): sub is ClientPushSubscription {
  if (!sub || typeof sub !== 'object') return false;
  const s = sub as Record<string, unknown>;
  if (!isValidPushEndpointUrl(s.endpoint)) return false;
  if (!s.keys || typeof s.keys !== 'object') return false;
  const k = s.keys as Record<string, unknown>;
  return (
    typeof k.p256dh === 'string' &&
    k.p256dh.length >= 16 &&
    k.p256dh.length <= 256 &&
    typeof k.auth === 'string' &&
    k.auth.length >= 8 &&
    k.auth.length <= 128
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`sub:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const { subscription, deviceId } = body;

    if (!isValidDeviceId(deviceId)) {
      return NextResponse.json({ error: 'Missing or invalid deviceId' }, { status: 400 });
    }

    if (!isValidSubscription(subscription)) {
      return NextResponse.json(
        { error: 'Invalid PushSubscription: must contain a valid public HTTPS push endpoint and keys' },
        { status: 400 }
      );
    }

    const userAgent = sanitizeTextInput(req.headers.get('user-agent'), 'Unknown', 256);
    const now = Date.now();

    const stored: StoredSubscription = {
      deviceId,
      subscription: {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
        },
        expirationTime: subscription.expirationTime ?? null,
      },
      createdAt: now,
      updatedAt: now,
      userAgent,
    };

    const key = `sub:${deviceId}`;
    await redis.set(key, stored);

    return NextResponse.json({
      success: true,
      mode: isUpstashConfigured ? 'LIVE' : 'MOCK_MODE',
      deviceId,
    });
  } catch (err: unknown) {
    console.error('[Push Subscribe] Error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Failed to store push subscription' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`sub_del:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(req.url);
    const body = await req.json().catch(() => null);
    const deviceId = searchParams.get('deviceId') || (body && body.deviceId);

    if (!isValidDeviceId(deviceId)) {
      return NextResponse.json({ error: 'Missing or invalid deviceId' }, { status: 400 });
    }

    const key = `sub:${deviceId}`;
    await redis.del(key);

    return NextResponse.json({
      success: true,
      deviceId,
      message: 'Subscription removed',
    });
  } catch (err: unknown) {
    console.error('[Push Unsubscribe] Error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Failed to remove push subscription' }, { status: 500 });
  }
}
