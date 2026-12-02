import { NextRequest, NextResponse } from 'next/server';
import { redis, qstash, isQStashConfigured } from '@/lib/push/config';
import {
  checkRateLimit,
  getClientIp,
  isValidDeviceId,
  isValidTimeOfDay,
  isValidTimeZone,
  sanitizeTextInput,
} from '@/lib/security/apiGuard';
import type { PracticeReminder, StoredSubscription } from '@/types/push';

export const dynamic = 'force-dynamic';

const MAX_REMINDERS_PER_DEVICE = 10;

function isValidReminderId(reminderId: unknown): reminderId is string {
  return typeof reminderId === 'string' && /^rem_[a-zA-Z0-9_-]{4,64}$/.test(reminderId);
}

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`rem_get:${ip}`, 60, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(req.url);
    const deviceId = searchParams.get('deviceId');

    if (!isValidDeviceId(deviceId)) {
      return NextResponse.json({ error: 'Missing or invalid deviceId' }, { status: 400 });
    }

    const reminderIdsKey = `reminders:${deviceId}`;
    const reminderIds = (await redis.get<string[]>(reminderIdsKey)) || [];

    const reminders: PracticeReminder[] = [];
    for (const id of reminderIds.slice(0, MAX_REMINDERS_PER_DEVICE)) {
      if (!isValidReminderId(id)) continue;
      const rem = await redis.get<PracticeReminder>(`reminder:${deviceId}:${id}`);
      if (rem) {
        reminders.push(rem);
      }
    }

    return NextResponse.json({
      success: true,
      reminders,
    });
  } catch (err: unknown) {
    console.error('[Reminders GET] Error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Failed to retrieve reminders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`rem_post:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const { deviceId, timeOfDay, timeZone, title, routineId, routineName } = body;

    if (!isValidDeviceId(deviceId)) {
      return NextResponse.json({ error: 'Missing or invalid deviceId' }, { status: 400 });
    }

    if (!isValidTimeOfDay(timeOfDay)) {
      return NextResponse.json(
        { error: 'timeOfDay must be a valid 24-hour HH:MM time (00:00–23:59)' },
        { status: 400 }
      );
    }

    const safeTimeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
    const safeTitle = sanitizeTextInput(title, 'Morning Pranayama Sadhana', 100);
    const safeRoutineId = sanitizeTextInput(routineId, 'set-35', 64);
    const safeRoutineName = sanitizeTextInput(routineName, '35 Minute Practice', 100);

    // Verify subscription exists
    const subKey = `sub:${deviceId}`;
    const existingSub = await redis.get<StoredSubscription>(subKey);
    if (!existingSub) {
      return NextResponse.json(
        { error: 'No active push subscription found for this device. Please enable notifications first.' },
        { status: 404 }
      );
    }

    // Enforce bounded reminders per device
    const reminderIdsKey = `reminders:${deviceId}`;
    const existingIds = (await redis.get<string[]>(reminderIdsKey)) || [];
    if (existingIds.length >= MAX_REMINDERS_PER_DEVICE) {
      return NextResponse.json(
        { error: `Maximum of ${MAX_REMINDERS_PER_DEVICE} reminders reached for this device.` },
        { status: 429 }
      );
    }

    const reminderId = 'rem_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const reminder: PracticeReminder = {
      id: reminderId,
      deviceId,
      title: safeTitle,
      timeOfDay,
      timeZone: safeTimeZone,
      routineId: safeRoutineId,
      routineName: safeRoutineName,
      enabled: true,
      createdAt: Date.now(),
    };

    // Calculate delay in seconds until next target time
    const [targetHour, targetMinute] = timeOfDay.split(':').map(Number);
    const now = new Date();
    const target = new Date(now);
    target.setHours(targetHour, targetMinute, 0, 0);

    if (target.getTime() <= now.getTime()) {
      target.setDate(target.getDate() + 1);
    }

    const delaySeconds = Math.max(10, Math.floor((target.getTime() - now.getTime()) / 1000));

    // Schedule via QStash if configured
    let qstashScheduleId: string | undefined;
    if (isQStashConfigured) {
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.NEXT_PUBLIC_SITE_URL ||
        'https://app.pranayamatimes.org';
      const webhookUrl = new URL('/api/push/webhook', baseUrl).toString();

      const qstashResult = await qstash.publishJSON({
        url: webhookUrl,
        delay: delaySeconds,
        body: {
          type: 'DAILY_REMINDER',
          deviceId,
          reminderId,
          title: reminder.title,
          body: `Time for your ${reminder.routineName} practice. Find a comfortable seated posture.`,
          url: '/practice',
          timestamp: Date.now(),
        },
      });

      if (qstashResult && 'messageId' in qstashResult) {
        qstashScheduleId = qstashResult.messageId;
      }
    }

    reminder.qstashScheduleId = qstashScheduleId;

    await redis.set(`reminder:${deviceId}:${reminderId}`, reminder);

    if (!existingIds.includes(reminderId)) {
      existingIds.push(reminderId);
      await redis.set(reminderIdsKey, existingIds);
    }

    return NextResponse.json({
      success: true,
      reminder,
      scheduledDelaySeconds: delaySeconds,
      mode: isQStashConfigured ? 'LIVE_QSTASH' : 'MOCK_LOCAL',
    });
  } catch (err: unknown) {
    console.error('[Reminders POST] Error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Failed to schedule reminder' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`rem_del:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(req.url);
    const body = await req.json().catch(() => null);

    const deviceId = searchParams.get('deviceId') || (body && body.deviceId);
    const reminderId = searchParams.get('reminderId') || (body && body.reminderId);

    if (!isValidDeviceId(deviceId) || !isValidReminderId(reminderId)) {
      return NextResponse.json({ error: 'Missing or invalid deviceId or reminderId' }, { status: 400 });
    }

    await redis.del(`reminder:${deviceId}:${reminderId}`);

    const reminderIdsKey = `reminders:${deviceId}`;
    const existingIds = (await redis.get<string[]>(reminderIdsKey)) || [];
    const updatedIds = existingIds.filter((id) => id !== reminderId);
    await redis.set(reminderIdsKey, updatedIds);

    return NextResponse.json({
      success: true,
      message: 'Reminder cancelled successfully',
      reminderId,
    });
  } catch (err: unknown) {
    console.error('[Reminders DELETE] Error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ error: 'Failed to cancel reminder' }, { status: 500 });
  }
}
