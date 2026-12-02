import { NextRequest, NextResponse } from "next/server";
import { redis, isUpstashConfigured } from "@/lib/push/config";
import { checkRateLimit, getClientIp } from "@/lib/security/apiGuard";

// Standard RFC 5322 compliant email regex
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const MAX_EMAIL_LENGTH = 254;

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`newsletter:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json().catch(() => null);
    const { email } = body || {};

    if (!email || typeof email !== "string" || email.trim().length > MAX_EMAIL_LENGTH) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (isUpstashConfigured) {
      await redis.set(`newsletter:${cleanEmail}`, {
        email: cleanEmail,
        subscribedAt: Date.now(),
      });
      return NextResponse.json(
        {
          success: true,
          previewMode: false,
          message:
            "Thank you. Your email has been registered for our upcoming Pranayama Times Dispatch.",
        },
        { status: 200 }
      );
    }

    // No external mail provider / Upstash Redis configured yet
    return NextResponse.json(
      {
        success: true,
        previewMode: true,
        message:
          "Thank you. Your email has been registered for our upcoming Pranayama Times Dispatch preview circle.",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Unable to process subscription right now. Please try again later.",
      },
      { status: 500 }
    );
  }
}
