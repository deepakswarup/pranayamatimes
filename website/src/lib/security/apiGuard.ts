import { NextRequest } from "next/server";

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 5000;

/**
 * Extract client IP from standard proxy headers safely.
 */
export function getClientIp(req: Request | NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

/**
 * Lightweight bounded in-memory sliding/fixed-window rate limiter per route & IP.
 * Returns { allowed, remaining, retryAfterSeconds }.
 */
export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();

  if (rateLimitStore.size > MAX_RATE_BUCKETS) {
    for (const [key, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
    if (rateLimitStore.size > MAX_RATE_BUCKETS) {
      rateLimitStore.clear();
    }
  }

  const existing = rateLimitStore.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, maxRequests - existing.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));

  return {
    allowed: existing.count <= maxRequests,
    remaining,
    retryAfterSeconds,
  };
}

/**
 * Strict device identifier check (prevents Redis key injection and oversized keys).
 */
export function isValidDeviceId(deviceId: unknown): deviceId is string {
  return typeof deviceId === "string" && /^[a-zA-Z0-9_-]{8,128}$/.test(deviceId);
}

/**
 * Strict PushSubscription endpoint validator guarding against SSRF to internal networks.
 */
export function isValidPushEndpointUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string" || rawUrl.length < 12 || rawUrl.length > 2048) {
    return false;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;

    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("[") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }

    return host.includes(".");
  } catch {
    return false;
  }
}

/**
 * Ensures push deep-link URLs are safe relative app paths (never external redirects or javascript: URIs).
 */
export function sanitizeRelativeAppUrl(rawUrl: unknown, fallback: string = "/practice"): string {
  if (typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed.slice(0, 256);
}

/**
 * Validates HH:MM 24-hour clock strings strictly (00:00 through 23:59).
 */
export function isValidTimeOfDay(timeOfDay: unknown): timeOfDay is string {
  if (typeof timeOfDay !== "string" || !/^\d{2}:\d{2}$/.test(timeOfDay)) {
    return false;
  }
  const [hours, minutes] = timeOfDay.split(":").map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

/**
 * Validates IANA timezone identifiers safely.
 */
export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length === 0 || tz.length > 64) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Clamps and strips ASCII control characters from user-supplied text labels.
 */
export function sanitizeTextInput(value: unknown, fallback: string, maxLength: number = 120): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLength);
}
