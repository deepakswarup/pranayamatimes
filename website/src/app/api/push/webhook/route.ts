import { NextRequest, NextResponse } from 'next/server';
import { redis, qstashReceiver, webpush, isVapidConfigured, isUpstashConfigured, isQStashConfigured } from '@/lib/push/config';
import {
  isValidDeviceId,
  isValidPushEndpointUrl,
  sanitizeRelativeAppUrl,
  sanitizeTextInput,
} from '@/lib/security/apiGuard';
import type { StoredSubscription, WebhookPushPayload } from '@/types/push';

export const dynamic = 'force-dynamic';

const MAX_WEBHOOK_BYTES = 16 * 1024;

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    if (rawBody.length > MAX_WEBHOOK_BYTES) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }

    // 1. Fail-closed QStash signature verification in live deployments
    const hasSigningKey = Boolean(process.env.QSTASH_CURRENT_SIGNING_KEY);
    if (isQStashConfigured || isUpstashConfigured) {
      if (!hasSigningKey) {
        console.error('[Push Webhook] Missing QSTASH_CURRENT_SIGNING_KEY while live push store is active.');
        return NextResponse.json({ error: 'Webhook verification misconfigured' }, { status: 500 });
      }

      const signature = req.headers.get('upstash-signature') || '';
      const isValid = await qstashReceiver.verify({
        signature,
        body: rawBody,
      }).catch(() => false);

      if (!isValid) {
        console.warn('[Push Webhook] Invalid QStash signature. Dropping request.');
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
      }
    }

    let payload: WebhookPushPayload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Malformed JSON payload' }, { status: 400 });
    }

    const { deviceId, title, body, url } = payload || {};
    if (!isValidDeviceId(deviceId)) {
      return NextResponse.json({ error: 'Missing or invalid deviceId in webhook payload' }, { status: 400 });
    }

    // 2. Fetch active push subscription from Redis
    const subKey = `sub:${deviceId}`;
    const storedSub = await redis.get<StoredSubscription>(subKey);

    if (!storedSub || !storedSub.subscription) {
      return NextResponse.json({ status: 'DROPPED_NO_SUBSCRIPTION' }, { status: 200 });
    }

    // Validate stored subscription endpoint against SSRF before dispatching
    if (!isValidPushEndpointUrl(storedSub.subscription.endpoint)) {
      console.warn(`[Push Webhook] Unsafe subscription endpoint for device ${deviceId}; removing.`);
      await redis.del(subKey);
      return NextResponse.json({ status: 'DROPPED_UNSAFE_ENDPOINT' }, { status: 200 });
    }

    // 3. Format Web Push Notification Payload
    const safeTitle = sanitizeTextInput(title, 'Pranayama Sadhana Reminder', 100);
    const safeBody = sanitizeTextInput(
      body,
      'Time for your daily breathing practice. Find a calm space.',
      240
    );
    const safeUrl = sanitizeRelativeAppUrl(url, '/practice');

    const notificationData = {
      title: safeTitle,
      body: safeBody,
      icon: '/icon-192.png',
      badge: '/favicon-32.png',
      tag: 'daily-reminder',
      renotify: true,
      data: {
        url: safeUrl,
        timestamp: Date.now(),
      },
    };

    // 4. Dispatch Push Notification
    if (!isVapidConfigured) {
      return NextResponse.json({
        success: true,
        mode: 'MOCK_MODE',
        delivered: notificationData,
      });
    }

    try {
      await webpush.sendNotification(
        storedSub.subscription,
        JSON.stringify(notificationData)
      );

      return NextResponse.json({
        success: true,
        mode: isUpstashConfigured ? 'LIVE' : 'MOCK_LOCAL',
        delivered: notificationData,
      });
    } catch (pushErr: unknown) {
      const err = pushErr as { statusCode?: number; message?: string };
      console.warn(`[Push Webhook] Web push delivery error for device ${deviceId}:`, err.message);

      if (err.statusCode === 404 || err.statusCode === 410) {
        await redis.del(subKey);
      }

      return NextResponse.json(
        { error: 'Failed to deliver push notification' },
        { status: 500 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[Push Webhook] Uncaught error:', message);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
