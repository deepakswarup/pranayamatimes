import { siteConfig } from "@/config/site";
import { getPosts, getPostBySlug } from "@/lib/wordpress/posts";
import { getRetreats, getRetreatBySlug } from "@/lib/wordpress/retreats";
import { getEvents } from "@/lib/wordpress/events";
import { ALL_BUILTIN_ROUTINES } from "@/data/routines";

const SITE_URL = siteConfig.url.replace(/\/+$/, "");

function stripHtmlTags(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface AgentToolDescriptor {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
  };
}

export const AGENT_TOOL_DESCRIPTORS: AgentToolDescriptor[] = [
  {
    name: "list_breathing_routines",
    title: "List Pranayama & Yoga Nidra Routines",
    description:
      "Lists all built-in classical pranayama sequences and guided Yoga Nidra audio sessions with durations.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["all", "pranayama", "yoga-nidra"],
          description: "Optional filter by routine category.",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_journal_articles",
    title: "List Pranayama Journal Articles",
    description:
      "Lists essays and scientific articles on breathwork, autonomic regulation, and classical pranayama.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          minimum: 1,
          maximum: 24,
          description: "Maximum number of articles to return (default 10).",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_retreats",
    title: "List Upcoming Breathwork Retreats",
    description:
      "Lists ongoing and upcoming residential silent breathwork retreats with dates, locations, pricing, and links.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          minimum: 1,
          maximum: 20,
          description: "Maximum number of retreats to return (default 10).",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_events",
    title: "List Workshops & Community Circles",
    description:
      "Lists live breathwork broadcasts, workshops, and community pranayama circles.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
];

export async function executeReadOnlyAgentTool(
  name: string,
  args: Record<string, unknown> = {}
): Promise<unknown> {
  switch (name) {
    case "list_breathing_routines": {
      const category = typeof args.category === "string" ? args.category : "all";
      const items = ALL_BUILTIN_ROUTINES.filter((r) =>
        category === "all" ? true : (r.category || "pranayama") === category
      ).map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category || "pranayama",
        durationMinutes: Math.round(r.totalDurationSeconds / 60),
        description: r.description,
        practiceUrl: siteConfig.appUrl,
        price: "Free",
      }));
      return { count: items.length, routines: items };
    }
    case "list_journal_articles": {
      const rawLimit = typeof args.limit === "number" ? args.limit : 10;
      const limit = Math.min(24, Math.max(1, Math.floor(rawLimit)));
      const posts = await getPosts({ limit });
      return {
        count: posts.length,
        articles: posts.map((a) => ({
          slug: a.slug,
          title: a.title,
          category: a.category,
          readingTime: a.readingTime,
          publishedAt: a.publishedAt,
          excerpt: a.excerpt,
          url: `${SITE_URL}/journal/${a.slug}`,
        })),
      };
    }
    case "list_retreats": {
      const rawLimit = typeof args.limit === "number" ? args.limit : 10;
      const limit = Math.min(20, Math.max(1, Math.floor(rawLimit)));
      const retreats = await getRetreats({ limit });
      return {
        count: retreats.length,
        retreats: retreats.map((r) => ({
          slug: r.slug,
          title: r.title,
          dates: r.dates,
          location: r.location,
          duration: r.duration,
          price: r.price || "See registration page",
          url: `${SITE_URL}/retreats/${r.slug}`,
          registrationUrl: r.externalUrl || `${SITE_URL}/retreats/${r.slug}`,
        })),
      };
    }
    case "list_events": {
      const events = await getEvents();
      return {
        count: events.length,
        events: events.map((e) => ({
          slug: e.slug,
          title: e.title,
          date: e.date,
          time: e.time,
          location: e.location,
          isOnline: e.isOnline,
          category: e.category,
          url: `${SITE_URL}/events`,
        })),
      };
    }
    default:
      return null;
  }
}

export async function buildLlmsTxt(): Promise<string> {
  const [articles, retreats, events] = await Promise.all([
    getPosts({ limit: 8 }),
    getRetreats({ limit: 8 }),
    getEvents(),
  ]);

  const lines: string[] = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    `${siteConfig.name} combines an editorial publication on breath science and classical yoga with a free, no-login guided Pranayama Timer and Yoga Nidra audio PWA.`,
    "",
    `- Website: ${SITE_URL}`,
    `- Timer App (PWA): ${siteConfig.appUrl}`,
    `- Contact Email: ${siteConfig.contact.email}`,
    `- Practice Hours: ${siteConfig.contact.hours}`,
    `- Pricing: Free & open access for the Timer App and Journal (no account required); residential retreats carry listed program tuition.`,
    "",
    "## Primary Pages",
    "",
    `- [Home](${SITE_URL}/): Overview of classical breathwork, guided timer preview, featured essays, and retreats.`,
    `- [Pranayama Timer App](${siteConfig.appUrl}): Free guided pranayama sequences and Yoga Nidra audio timer.`,
    `- [Journal & Essays](${SITE_URL}/journal): Articles on autonomic physiology, slow exhalation, and traditional pranayama.`,
    `- [Residential Retreats](${SITE_URL}/retreats): Upcoming silent breathwork immersions and pricing details.`,
    `- [Events & Circles](${SITE_URL}/events): Live online broadcasts and workshops.`,
    `- [About](${SITE_URL}/about): Mission, lineage, and philosophy of Pranayama Times.`,
    `- [Contact & FAQ](${SITE_URL}/contact): Direct support email (${siteConfig.contact.email}) and frequently asked questions.`,
    "",
    "## Guided Timer & Yoga Nidra Routines",
    "",
  ];

  for (const routine of ALL_BUILTIN_ROUTINES) {
    const mins = Math.round(routine.totalDurationSeconds / 60);
    lines.push(
      `- [${routine.name}](${SITE_URL}/practice): ${mins} min (${routine.category || "pranayama"}) — ${routine.description}`
    );
  }

  if (articles.length > 0) {
    lines.push("", "## Journal Essays", "");
    for (const article of articles) {
      lines.push(
        `- [${article.title}](${SITE_URL}/journal/${article.slug}): ${article.excerpt}`
      );
    }
  }

  if (retreats.length > 0) {
    lines.push("", "## Upcoming Residential Retreats", "");
    for (const retreat of retreats) {
      const priceNote = retreat.price ? ` (${retreat.price})` : "";
      lines.push(
        `- [${retreat.title}](${SITE_URL}/retreats/${retreat.slug}): ${retreat.dates} in ${retreat.location}${priceNote} — ${retreat.tagline}`
      );
    }
  }

  if (events.length > 0) {
    lines.push("", "## Workshops & Community Events", "");
    for (const ev of events) {
      lines.push(
        `- [${ev.title}](${SITE_URL}/events): ${ev.date} (${ev.time}) — ${ev.location}`
      );
    }
  }

  lines.push(
    "",
    "## Machine-Readable Endpoints",
    "",
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Canonical URL index with last-modified timestamps.`,
    `- [MCP Server Card](${SITE_URL}/.well-known/mcp/server-card.json): Model Context Protocol discovery card for read-only tools.`,
    `- [MCP Streamable HTTP Endpoint](${SITE_URL}/api/mcp): JSON-RPC 2.0 endpoint supporting tools/list, tools/call, and resources/list.`,
    `- [Markdown Negotiation](${SITE_URL}/): Send \`Accept: text/markdown\` to any page URL to receive clean Markdown.`,
    "",
    "## Optional",
    "",
    `- [Privacy Policy](${SITE_URL}/privacy): Zero-account privacy philosophy and local browser storage disclosure.`,
    `- [Terms of Practice](${SITE_URL}/terms): Educational disclaimer and safety guidance.`,
    ""
  );

  return lines.join("\n");
}

export async function renderPageAsMarkdown(
  pathname: string
): Promise<{ status: number; markdown: string }> {
  const normalized =
    pathname === "/" ? "/" : pathname.replace(/\/+$/, "");

  if (normalized === "/") {
    const [articles, retreats] = await Promise.all([
      getPosts({ limit: 3 }),
      getRetreats({ limit: 3 }),
    ]);

    const md = [
      `# ${siteConfig.name} — ${siteConfig.tagline}`,
      "",
      `Canonical URL: ${SITE_URL}/`,
      `Timer App: ${siteConfig.appUrl} (Free, No Account Required)`,
      `Contact: ${siteConfig.contact.email} (${siteConfig.contact.hours})`,
      "",
      "## Overview",
      "",
      siteConfig.description,
      "",
      "## Built-In Pranayama & Yoga Nidra Routines",
      "",
      ...ALL_BUILTIN_ROUTINES.map(
        (r) =>
          `- **${r.name}** (${Math.round(r.totalDurationSeconds / 60)} min, Free): ${r.description}`
      ),
      "",
      "## Featured Journal Essays",
      "",
      ...articles.map(
        (a) =>
          `- [${a.title}](${SITE_URL}/journal/${a.slug}) (${a.readingTime}): ${a.excerpt}`
      ),
      "",
      "## Upcoming Retreats",
      "",
      ...retreats.map(
        (r) =>
          `- [${r.title}](${SITE_URL}/retreats/${r.slug}) — ${r.dates}, ${r.location}${r.price ? `, ${r.price}` : ""}`
      ),
      "",
      "## Key Links",
      "",
      `- [About](${SITE_URL}/about)`,
      `- [Contact & FAQ](${SITE_URL}/contact)`,
      `- [Journal](${SITE_URL}/journal)`,
      `- [Retreats](${SITE_URL}/retreats)`,
      `- [Events](${SITE_URL}/events)`,
      `- [Privacy Policy](${SITE_URL}/privacy)`,
      `- [Terms of Practice](${SITE_URL}/terms)`,
      "",
    ].join("\n");

    return { status: 200, markdown: md };
  }

  if (normalized === "/about") {
    return {
      status: 200,
      markdown: [
        "# About Pranayama Times",
        "",
        `Canonical URL: ${SITE_URL}/about`,
        `Contact: ${siteConfig.contact.email}`,
        "",
        "Pranayama Times is an independent digital publication and sadhana platform dedicated to authentic yogic pranayama, autonomic nervous system science, and meditative quietude.",
        "",
        "## Core Offerings (Free & Open Access)",
        "",
        `- **Pranayama Timer (${siteConfig.appUrl})**: Distraction-free audio-guided breathing sets and Yoga Nidra sessions. Price: Free ($0), no login required.`,
        `- **Editorial Journal (${SITE_URL}/journal)**: Evidence-informed essays on slow breath ratios, vagal tone, and classical practices.`,
        `- **Silent Retreats (${SITE_URL}/retreats)**: Curated residential breathwork immersions in partnership with Still Mountain (https://smwr.org).`,
        "",
      ].join("\n"),
    };
  }

  if (normalized === "/contact") {
    return {
      status: 200,
      markdown: [
        "# Contact & Inquiries — Pranayama Times",
        "",
        `Canonical URL: ${SITE_URL}/contact`,
        "",
        `- **Email:** ${siteConfig.contact.email}`,
        `- **Office:** ${siteConfig.contact.location}`,
        `- **Practice Hours:** ${siteConfig.contact.hours}`,
        "",
        "## Frequently Asked Questions",
        "",
        "### Is the Pranayama Timer completely free?",
        "Yes. The timer and educational resources are 100% free and open to all practitioners ($0, no account or login required).",
        "",
        "### How do I install the timer app on my phone?",
        `Open ${siteConfig.appUrl} in Safari (iOS) or Chrome (Android) and choose 'Add to Home Screen' / 'Install App'.`,
        "",
      ].join("\n"),
    };
  }

  if (normalized === "/journal") {
    const articles = await getPosts();
    return {
      status: 200,
      markdown: [
        "# Pranayama Times Journal & Essays",
        "",
        `Canonical URL: ${SITE_URL}/journal`,
        "",
        ...articles.flatMap((a) => [
          `## [${a.title}](${SITE_URL}/journal/${a.slug})`,
          `*Category:* ${a.category} | *Read time:* ${a.readingTime} | *Published:* ${a.publishedAt}`,
          "",
          a.excerpt,
          "",
        ]),
      ].join("\n"),
    };
  }

  if (normalized.startsWith("/journal/")) {
    const slug = normalized.slice("/journal/".length);
    const article = await getPostBySlug(slug);
    if (!article) {
      return {
        status: 404,
        markdown: `# 404 — Article Not Found\n\nNo article found at \`${normalized}\`.\n`,
      };
    }
    const bodyText = stripHtmlTags(article.content || article.excerpt);
    return {
      status: 200,
      markdown: [
        `# ${article.title}`,
        "",
        `Canonical URL: ${SITE_URL}/journal/${article.slug}`,
        `Author: ${article.author.name} | Category: ${article.category} | Published: ${article.publishedAt}`,
        "",
        article.excerpt,
        "",
        bodyText,
        "",
      ].join("\n"),
    };
  }

  if (normalized === "/retreats") {
    const retreats = await getRetreats();
    return {
      status: 200,
      markdown: [
        "# Residential Immersions & Sanctuaries",
        "",
        `Canonical URL: ${SITE_URL}/retreats`,
        "",
        ...retreats.flatMap((r) => [
          `## [${r.title}](${SITE_URL}/retreats/${r.slug})`,
          `*Dates:* ${r.dates} | *Location:* ${r.location} | *Duration:* ${r.duration}${r.price ? ` | *Price:* ${r.price}` : ""}`,
          "",
          r.description,
          "",
        ]),
      ].join("\n"),
    };
  }

  if (normalized.startsWith("/retreats/")) {
    const slug = normalized.slice("/retreats/".length);
    const retreat = await getRetreatBySlug(slug);
    if (!retreat) {
      return {
        status: 404,
        markdown: `# 404 — Retreat Not Found\n\nNo retreat found at \`${normalized}\`.\n`,
      };
    }
    return {
      status: 200,
      markdown: [
        `# ${retreat.title}`,
        "",
        `Canonical URL: ${SITE_URL}/retreats/${retreat.slug}`,
        `Dates: ${retreat.dates}`,
        `Location: ${retreat.location}`,
        `Duration: ${retreat.duration}`,
        `Price: ${retreat.price || "See registration page"}`,
        `External Registration: ${retreat.externalUrl || `${SITE_URL}/retreats/${retreat.slug}`}`,
        "",
        retreat.tagline,
        "",
        retreat.description,
        "",
        "## Highlights",
        "",
        ...retreat.highlights.map((h) => `- ${h}`),
        "",
      ].join("\n"),
    };
  }

  if (normalized === "/events") {
    const events = await getEvents();
    return {
      status: 200,
      markdown: [
        "# Events & Community Broadcasts",
        "",
        `Canonical URL: ${SITE_URL}/events`,
        "",
        ...events.flatMap((e) => [
          `## ${e.title}`,
          `*Date:* ${e.date} | *Time:* ${e.time} | *Location:* ${e.location} | *Type:* ${e.category}`,
          "",
          e.description,
          "",
        ]),
      ].join("\n"),
    };
  }

  if (normalized === "/practice") {
    return {
      status: 200,
      markdown: [
        "# Pranayama Timer — Guided Breathing & Yoga Nidra Application",
        "",
        `App URL: ${siteConfig.appUrl}`,
        "Price: Free ($0, No Account Required)",
        "",
        "## Available Routines",
        "",
        ...ALL_BUILTIN_ROUTINES.map(
          (r) =>
            `- **${r.name}** (${Math.round(r.totalDurationSeconds / 60)} min): ${r.description}`
        ),
        "",
      ].join("\n"),
    };
  }

  if (normalized === "/privacy") {
    return {
      status: 200,
      markdown: [
        "# Privacy Policy — Pranayama Times",
        "",
        `Canonical URL: ${SITE_URL}/privacy`,
        "",
        "Pranayama Times allows full use of the educational journal and online Pranayama Timer without creating an account or submitting personal identifying details.",
        "",
      ].join("\n"),
    };
  }

  if (normalized === "/terms") {
    return {
      status: 200,
      markdown: [
        "# Terms of Practice — Pranayama Times",
        "",
        `Canonical URL: ${SITE_URL}/terms`,
        "",
        "All articles, technique descriptions, and breath guidance on Pranayama Times are educational wellness resources and do not constitute medical advice.",
        "",
      ].join("\n"),
    };
  }

  return {
    status: 404,
    markdown: `# 404 — Page Not Found\n\nThe requested resource \`${normalized}\` does not exist.\n`,
  };
}

export function buildMcpServerCard() {
  return {
    $schema: "https://modelcontextprotocol.io/schemas/server-card.json",
    name: "org.pranayamatimes.mcp",
    title: "Pranayama Times MCP Server",
    version: "1.0.0",
    description:
      "Read-only Model Context Protocol server exposing classical pranayama routines, breath science articles, silent retreats, and events from Pranayama Times.",
    websiteUrl: SITE_URL,
    serverInfo: {
      name: "pranayama-times",
      title: "Pranayama Times",
      version: "1.0.0",
    },
    protocolVersion: "2025-06-18",
    supportedProtocolVersions: ["2025-06-18", "2024-11-05"],
    transport: {
      type: "streamable-http",
      endpoint: `${SITE_URL}/api/mcp`,
    },
    remotes: [
      {
        type: "streamable-http",
        url: `${SITE_URL}/api/mcp`,
        supportedProtocolVersions: ["2025-06-18", "2024-11-05"],
      },
    ],
    capabilities: {
      tools: { listChanged: false },
      resources: { listChanged: false },
    },
    tools: AGENT_TOOL_DESCRIPTORS,
    resources: [
      {
        uri: `${SITE_URL}/llms.txt`,
        name: "llms-txt",
        description: "Site summary and curated content index for LLMs",
        mimeType: "text/plain",
      },
    ],
  };
}
