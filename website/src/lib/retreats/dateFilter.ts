import { Retreat } from "@/types";

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export interface ParsedDateRange {
  start: Date;
  end: Date;
  isTba: boolean;
}

function parseSide(
  fragment: string,
  fallbackMonth?: number,
  fallbackYear?: number
): { month?: number; day?: number; year?: number } {
  const cleaned = fragment
    .toLowerCase()
    .replace(/(\d+)(st|nd|rd|th)\b/g, "$1")
    .replace(/,/g, " ")
    .trim();

  const yearMatch = cleaned.match(/\b(20\d{2})\b/);
  const year = yearMatch ? parseInt(yearMatch[1], 10) : fallbackYear;

  const monthRegex =
    /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/;
  const monthMatch = cleaned.match(monthRegex);
  const month = monthMatch ? MONTH_INDEX[monthMatch[1]] : fallbackMonth;

  // Match day number distinct from the 4-digit year
  const withoutYear = cleaned.replace(/\b20\d{2}\b/g, " ");
  const dayMatch = withoutYear.match(/\b(\d{1,2})\b/);
  const day = dayMatch ? parseInt(dayMatch[1], 10) : undefined;

  return { month, day, year };
}

/**
 * Parse a retreat date range string (e.g. "Dec 9 - Dec 15, 2026",
 * "Dec 31, 2026 - Jan 3, 2027", "March 19-22 2027", "Spring 2027 – Dates TBA")
 * into concrete local start and end Date boundaries.
 */
export function parseRetreatDateRange(rawDate: string): ParsedDateRange | null {
  if (!rawDate || typeof rawDate !== "string") return null;
  const text = rawDate.trim();
  if (!text) return null;

  // Handle seasonal / TBA placeholders such as "Spring 2027 – Dates TBA"
  if (/\btba\b/i.test(text) || /\b(spring|summer|fall|autumn|winter|upcoming)\b/i.test(text)) {
    const yearMatch = text.match(/\b(20\d{2})\b/);
    if (!yearMatch) return null;
    const year = parseInt(yearMatch[1], 10);
    const lower = text.toLowerCase();

    if (lower.includes("spring")) {
      return { start: new Date(year, 2, 20), end: new Date(year, 5, 20), isTba: true };
    }
    if (lower.includes("summer")) {
      return { start: new Date(year, 5, 21), end: new Date(year, 8, 21), isTba: true };
    }
    if (lower.includes("fall") || lower.includes("autumn")) {
      return { start: new Date(year, 8, 22), end: new Date(year, 11, 20), isTba: true };
    }
    if (lower.includes("winter")) {
      return { start: new Date(year, 11, 21), end: new Date(year + 1, 2, 19), isTba: true };
    }
    return { start: new Date(year, 0, 1), end: new Date(year, 11, 31), isTba: true };
  }

  // Split range by "-", "–", "—", or " to "
  const parts = text.split(/\s*(?:–|—|-|\bto\b)\s*/i).filter(Boolean);
  if (parts.length === 0) return null;

  const yearMatches = text.match(/\b(20\d{2})\b/g);
  const defaultYear = yearMatches ? parseInt(yearMatches[yearMatches.length - 1], 10) : undefined;
  if (!defaultYear) return null;

  if (parts.length === 1) {
    const single = parseSide(parts[0], undefined, defaultYear);
    if (single.month === undefined || single.day === undefined || !single.year) return null;
    const date = new Date(single.year, single.month, single.day);
    return { start: date, end: date, isTba: false };
  }

  const left = parseSide(parts[0], undefined, undefined);
  const right = parseSide(parts[parts.length - 1], left.month, defaultYear);

  const startYear = left.year ?? right.year ?? defaultYear;
  const startMonth = left.month ?? right.month;
  const startDay = left.day;

  const endYear = right.year ?? defaultYear;
  const endMonth = right.month ?? startMonth;
  const endDay = right.day ?? startDay;

  if (
    startMonth === undefined ||
    startDay === undefined ||
    endMonth === undefined ||
    endDay === undefined
  ) {
    return null;
  }

  return {
    start: new Date(startYear, startMonth, startDay),
    end: new Date(endYear, endMonth, endDay),
    isTba: false,
  };
}

/**
 * Filter a list of date strings down to only ongoing/upcoming ranges (end >= today)
 * sorted chronologically by start date.
 */
export function filterOngoingDateStrings(
  dateStrings: string[],
  now: Date = new Date()
): { label: string; parsed: ParsedDateRange }[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  return dateStrings
    .map((label) => ({ label: label.trim(), parsed: parseRetreatDateRange(label) }))
    .filter((entry): entry is { label: string; parsed: ParsedDateRange } => {
      if (!entry.parsed) return false;
      return entry.parsed.end.getTime() >= startOfToday;
    })
    .sort((a, b) => a.parsed.start.getTime() - b.parsed.start.getTime());
}

/**
 * Exclude expired retreats and sort ongoing/upcoming retreats chronologically
 * by their soonest active/future date range.
 */
export function filterOngoingRetreats(retreats: Retreat[], now: Date = new Date()): Retreat[] {
  const enriched: Array<{ retreat: Retreat; sortTime: number; isTba: boolean }> = [];

  for (const retreat of retreats) {
    const candidates =
      retreat.upcomingDates && retreat.upcomingDates.length > 0
        ? retreat.upcomingDates
        : retreat.dates
        ? [retreat.dates]
        : [];

    const validDates = filterOngoingDateStrings(candidates, now);
    if (validDates.length === 0) {
      continue;
    }

    const soonest = validDates[0];
    enriched.push({
      retreat: {
        ...retreat,
        dates: soonest.label,
        upcomingDates: validDates.map((d) => d.label),
      },
      sortTime: soonest.parsed.start.getTime(),
      isTba: soonest.parsed.isTba,
    });
  }

  return enriched
    .sort((a, b) => {
      if (a.sortTime !== b.sortTime) return a.sortTime - b.sortTime;
      if (a.isTba !== b.isTba) return a.isTba ? 1 : -1;
      return 0;
    })
    .map((item) => item.retreat);
}
