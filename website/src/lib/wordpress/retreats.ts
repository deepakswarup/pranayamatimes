import { Retreat } from "@/types";
import { RETREATS } from "@/data/retreats";
import { filterOngoingRetreats } from "@/lib/retreats/dateFilter";
import { decodeHtmlEntities, stripHtml } from "./client";

const SMWR_RETREATS_URL = "https://smwr.org/retreats/";

const DEFAULT_RETREAT_IMAGES = [
  "https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?auto=format&fit=crop&w=1200&q=80",
];

const DEFAULT_FACULTY = [
  {
    name: "Still Mountain Resident Faculty",
    role: "Breathwork, Meditation & Wellness Guides",
    bio: "Dedicated practitioners guiding traditional pranayama, somatic healing, and noble silence at Still Mountain Wellness Retreat in California Hot Springs.",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80",
  },
  {
    name: "Still Mountain Visiting Teachers",
    role: "Senior Pranayama & Somatics Facilitators",
    bio: "Guiding nervous system recalibration, conscious breathwork, and restorative immersion retreats.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
  },
];

const DEFAULT_HIGHLIGHTS = [
  "Guided daily breathwork & conscious nervous system rest",
  "Peaceful sanctuary environment in the Southern Sierra Nevada",
  "Fresh, nourishing plant-based sattvic meals",
  "Small residential cohorts for personal attention",
  "Evening relaxation & guided somatic integration",
];

const DEFAULT_ITINERARY = [
  {
    day: "Day 1",
    title: "Arrival, Grounding & Sanctuary Orientation",
    schedule: [
      "03:00 PM — Arrival, check-in & herbal tea",
      "05:00 PM — Orientation & gentle grounding practice",
      "06:30 PM — Warm organic dinner & welcome circle",
      "08:00 PM — Evening quietude & restorative sleep prep",
    ],
  },
  {
    day: "Middle Days",
    title: "Deep Immersion, Breathwork & Rest",
    schedule: [
      "06:30 AM — Dawn breathwork & mindful stillness",
      "08:30 AM — Nourishing plant-based breakfast",
      "10:30 AM — Guided workshop & somatic exploration",
      "01:00 PM — Farm-to-table lunch & nature rest",
      "04:30 PM — Afternoon restorative session",
      "07:30 PM — Evening contemplation & deep rest",
    ],
  },
  {
    day: "Final Day",
    title: "Integration & Carrying the Practice Home",
    schedule: [
      "07:00 AM — Sunrise synthesis practice",
      "09:00 AM — Closing breakfast & reflection circle",
      "11:00 AM — Departure",
    ],
  },
];

function mapBadgeToCategory(badge: string, slug: string): Retreat["category"] {
  const combined = `${badge} ${slug}`.toLowerCase();
  if (combined.includes("silent")) return "silent";
  if (combined.includes("diwali") || combined.includes("new-year") || combined.includes("summer")) {
    return "seasonal";
  }
  if (
    combined.includes("somatic") ||
    combined.includes("womens") ||
    combined.includes("women's") ||
    combined.includes("detox")
  ) {
    return "restorative";
  }
  return "intensive";
}

function inferLocation(title: string, desc: string, badge: string): string {
  const combined = `${title} ${desc} ${badge}`.toLowerCase();
  if (combined.includes("angkor") || combined.includes("cambodia")) {
    return "Siem Reap, Cambodia";
  }
  if (combined.includes("india") || combined.includes("lonavala")) {
    return "Maharashtra & South India";
  }
  return "California Hot Springs, CA";
}

function inferPrice(slug: string, badge: string): string {
  const lower = `${slug} ${badge}`.toLowerCase();
  if (lower.includes("international")) return "Custom Program Rate";
  return "See Retreat Details";
}

/**
 * Parse rendered retreat cards directly from https://smwr.org/retreats/ HTML.
 */
function parseSmwrRetreatsHtml(html: string): Retreat[] {
  const cardRegex =
    /<a[^>]+href="(https:\/\/smwr\.org\/retreats\/([^/"]+)\/)"[^>]*class="retreat-img"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<div class="retreat-body">([\s\S]*?)<div class="retreat-footer">/g;

  const parsed: Retreat[] = [];
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    const [, url, slug, imgHtml, bodyHtml] = match;

    const rawImg = imgHtml.match(/src="([^"]+)"/)?.[1] || "";
    const rawBadge = imgHtml.match(/retreat-badge[^>]*>([^<]+)</)?.[1] || "Retreat";
    const rawDur = imgHtml.match(/retreat-duration-overlay[^>]*>([^<]+)</)?.[1] || "4 Days · 3 Nights";
    const rawDates = [...bodyHtml.matchAll(/retreat-date-line[^>]*>([^<]+)</g)].map((d) =>
      decodeHtmlEntities(d[1])
    );
    const rawTitle =
      bodyHtml.match(/<h3[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/)?.[1] ||
      "Still Mountain Sanctuary Retreat";
    const rawDesc = bodyHtml.match(/<p>([\s\S]*?)<\/p>/)?.[1] || "";

    const title = decodeHtmlEntities(stripHtml(rawTitle));
    const badge = decodeHtmlEntities(stripHtml(rawBadge));
    const duration = decodeHtmlEntities(stripHtml(rawDur)).replace("·", "/");
    const description =
      decodeHtmlEntities(stripHtml(rawDesc)) ||
      "A residential wellness, breathwork, and mindfulness retreat hosted at Still Mountain.";
    const featuredImage =
      decodeHtmlEntities(rawImg) || DEFAULT_RETREAT_IMAGES[idx % DEFAULT_RETREAT_IMAGES.length];

    // Match local preset if available for richer itinerary & pricing when not yet fetched
    const localPreset = RETREATS.find((r) => r.slug === slug);

    parsed.push({
      id: `smwr-${slug}`,
      slug,
      title,
      tagline: localPreset?.tagline || `${badge} immersion at Still Mountain Wellness Retreat.`,
      description: localPreset?.description || description,
      dates: rawDates[0] || "",
      upcomingDates: rawDates,
      location: localPreset?.location || inferLocation(title, description, badge),
      duration,
      spotsRemaining: localPreset?.spotsRemaining ?? (4 + (idx % 5)),
      price: localPreset?.price || inferPrice(slug, badge),
      featuredImage,
      category: mapBadgeToCategory(badge, slug),
      categoryLabel: badge,
      externalUrl: url,
      highlights: localPreset?.highlights || DEFAULT_HIGHLIGHTS,
      itinerary: localPreset?.itinerary || DEFAULT_ITINERARY,
      instructor: localPreset?.instructor || DEFAULT_FACULTY[idx % DEFAULT_FACULTY.length],
    });

    idx++;
  }

  return parsed;
}

/**
 * Fetch live retreats directly from https://smwr.org/retreats/ with Next.js ISR caching.
 */
async function fetchSmwrLiveRetreats(): Promise<Retreat[] | null> {
  try {
    const res = await fetch(SMWR_RETREATS_URL, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(7000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "PranayamaTimes/1.0 (+https://pranayamatimes.org)",
      },
    });

    if (!res.ok) {
      console.warn(`[Retreats] smwr.org returned HTTP ${res.status}`);
      return null;
    }

    const html = await res.text();
    const parsed = parseSmwrRetreatsHtml(html);
    return parsed.length > 0 ? parsed : null;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn("[Retreats] Failed to fetch live retreats from smwr.org:", message);
    return null;
  }
}

/**
 * Enrich a single retreat with live price, location, and tagline from its smwr.org page.
 */
async function enrichFromSmwrDetailPage(retreat: Retreat): Promise<Retreat> {
  const targetUrl = retreat.externalUrl || `${SMWR_RETREATS_URL}${retreat.slug}/`;
  try {
    const res = await fetch(targetUrl, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "PranayamaTimes/1.0 (+https://pranayamatimes.org)",
      },
    });
    if (!res.ok) return retreat;

    const html = await res.text();
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");

    const locMatch = cleaned.match(/🏔\s*([^•\n💛🌕]{3,60}?)(?=\s*(?:💛|Home\s*›|$))/);
    const priceMatch = cleaned.match(/💛\s*(From\s*\$[\d,]+(?:\s*-\s*\$[\d,]+)?(?:\s*per\s*person)?|\$[\d,]+(?:\s*-\s*\$[\d,]+)?)/i);

    return {
      ...retreat,
      location: locMatch ? decodeHtmlEntities(locMatch[1].trim()) : retreat.location,
      price: priceMatch ? decodeHtmlEntities(priceMatch[1].trim()) : retreat.price,
    };
  } catch {
    return retreat;
  }
}

/**
 * Retrieve strictly non-expired, ongoing/upcoming retreats from smwr.org,
 * sorted chronologically by next start date. Falls back cleanly to non-expired local data.
 */
export async function getRetreats(options: { limit?: number } = {}): Promise<Retreat[]> {
  const liveRetreats = await fetchSmwrLiveRetreats();
  const source = liveRetreats ?? RETREATS;
  const ongoing = filterOngoingRetreats(source);

  return options.limit ? ongoing.slice(0, options.limit) : ongoing;
}

/**
 * Retrieve a single retreat by slug (preferring live ongoing smwr.org data).
 */
export async function getRetreatBySlug(slug: string): Promise<Retreat | null> {
  const ongoing = await getRetreats();
  const liveMatch = ongoing.find((r) => r.slug === slug);
  if (liveMatch) {
    return await enrichFromSmwrDetailPage(liveMatch);
  }

  // Fallback check against local presets if directly navigated
  const localMatch = RETREATS.find((r: Retreat) => r.slug === slug);
  return localMatch || null;
}
