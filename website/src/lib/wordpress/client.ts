import { siteConfig } from "@/config/site";

export const WORDPRESS_API_URL = siteConfig.wordpressUrl;

/**
 * Cleanly decode common HTML entities that WordPress REST API returns in rendered titles and excerpts.
 */
export function decodeHtmlEntities(text: string): string {
  if (!text) return "";
  return text
    .replace(/&amp;/g, "&")
    .replace(/&#038;/g, "&")
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&hellip;/g, "...")
    .replace(/\[&hellip;\]/g, "...")
    .replace(/&#8230;/g, "...")
    .replace(/&nbsp;/g, " ")
    .trim();
}

/**
 * Sanitize external WordPress HTML before injecting via dangerouslySetInnerHTML.
 * Strips executable elements, inline event handlers, and javascript:/data: URIs.
 */
export function sanitizeEditorialHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(script|iframe|object|embed|svg|style|form|input|button|textarea|select|meta|link|base)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed|svg|style|form|input|button|textarea|select|meta|link|base)[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"')
    .trim();
}

/**
 * Validate external HTTP/HTTPS URLs safely.
 */
export function sanitizeExternalUrl(rawUrl: string | undefined, fallback: string = "/contact"): string {
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Fallback
  }
  return fallback;
}

/**
 * Strip HTML tags from a string (useful for clean excerpts and SEO meta descriptions)
 */
export function stripHtml(html: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

/**
 * Calculate approximate reading time in minutes
 */
export function calculateReadingTime(html: string): string {
  const text = stripHtml(html);
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

/**
 * Format a WordPress ISO date string into a clean, human-readable date.
 */
export function formatWpDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/**
 * Native server-side fetch wrapper for WordPress REST API with Next.js ISR revalidation.
 */
export async function fetchWP<T>(
  endpoint: string,
  params: Record<string, string | number | boolean | undefined> = {},
  revalidate: number = 3600
): Promise<T | null> {
  try {
    const url = new URL(
      endpoint.startsWith("http") ? endpoint : `${WORDPRESS_API_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`
    );

    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined) {
        url.searchParams.set(key, String(val));
      }
    });

    const res = await fetch(url.toString(), {
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      console.warn(`[WordPress API] HTTP ${res.status} error fetching ${url.toString()}`);
      return null;
    }

    const data: T = await res.json();
    return data;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[WordPress API] Network or fetch error for endpoint "${endpoint}":`, message);
    return null;
  }
}
