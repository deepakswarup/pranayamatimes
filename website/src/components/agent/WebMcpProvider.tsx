"use client";

import { useEffect } from "react";
import { ALL_BUILTIN_ROUTINES } from "@/data/routines";
import { getAppUrl } from "@/config/site";

interface WebMcpToolConfig {
  name: string;
  title?: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
    consequentialHint?: boolean;
  };
  execute: (input: Record<string, unknown>) => Promise<string>;
}

interface ModelContextContainer {
  registerTool?: (
    tool: WebMcpToolConfig,
    options?: { signal?: AbortSignal }
  ) => void | Promise<void>;
  provideContext?: (options: { tools: WebMcpToolConfig[] }) => void | Promise<void>;
  unregisterTool?: (name: string) => void | Promise<void>;
}

async function callMcpTool(
  name: string,
  args: Record<string, unknown> = {}
): Promise<string> {
  const response = await fetch("/api/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `${name}-${Date.now()}`,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });

  if (!response.ok) {
    return JSON.stringify({ error: `Request failed with HTTP ${response.status}` });
  }

  const payload = (await response.json()) as {
    result?: { structuredContent?: unknown };
  };
  return JSON.stringify(payload?.result?.structuredContent ?? {});
}

export function WebMcpProvider() {
  useEffect(() => {
    const docCtx = (document as Document & { modelContext?: ModelContextContainer })
      .modelContext;
    const navCtx = (navigator as Navigator & { modelContext?: ModelContextContainer })
      .modelContext;

    const contexts: ModelContextContainer[] = [];
    if (docCtx) contexts.push(docCtx);
    if (navCtx && navCtx !== docCtx) contexts.push(navCtx);

    if (contexts.length === 0) return;

    const controller = new AbortController();

    const tools: WebMcpToolConfig[] = [
      {
        name: "list_breathing_routines",
        title: "List Pranayama & Yoga Nidra Routines",
        description:
          "Returns all free guided pranayama sequences and Yoga Nidra audio sessions available in Pranayama Times.",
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
        annotations: { readOnlyHint: true, consequentialHint: false },
        execute: async (input) => {
          const category =
            typeof input?.category === "string" ? input.category : "all";
          const routines = ALL_BUILTIN_ROUTINES.filter((r) =>
            category === "all" ? true : (r.category || "pranayama") === category
          ).map((r) => ({
            id: r.id,
            name: r.name,
            category: r.category || "pranayama",
            durationMinutes: Math.round(r.totalDurationSeconds / 60),
            description: r.description,
            price: "Free",
          }));
          return JSON.stringify({ count: routines.length, routines });
        },
      },
      {
        name: "list_journal_articles",
        title: "List Journal Essays",
        description:
          "Fetches essays on classical pranayama, vagal regulation, and breath science.",
        inputSchema: {
          type: "object",
          properties: {
            limit: {
              type: "number",
              minimum: 1,
              maximum: 24,
              description: "Maximum number of articles to return.",
            },
          },
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, consequentialHint: false },
        execute: async (input) => callMcpTool("list_journal_articles", input),
      },
      {
        name: "list_retreats",
        title: "List Upcoming Retreats",
        description:
          "Fetches upcoming silent breathwork retreats with dates, locations, and pricing.",
        inputSchema: {
          type: "object",
          properties: {
            limit: {
              type: "number",
              minimum: 1,
              maximum: 20,
              description: "Maximum number of retreats to return.",
            },
          },
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, consequentialHint: false },
        execute: async (input) => callMcpTool("list_retreats", input),
      },
      {
        name: "open_timer_practice",
        title: "Open Pranayama Timer App",
        description:
          "Returns the URL for the Pranayama Timer web application and optionally navigates to it.",
        inputSchema: {
          type: "object",
          properties: {
            navigate: {
              type: "boolean",
              description: "When true, navigates the browser tab to the timer app.",
            },
          },
          additionalProperties: false,
        },
        annotations: { readOnlyHint: true, consequentialHint: false },
        execute: async (input) => {
          const url = getAppUrl();
          if (input?.navigate === true) {
            window.location.assign(url);
          }
          return JSON.stringify({ url, price: "Free" });
        },
      },
    ];

    for (const ctx of contexts) {
      try {
        if (typeof ctx.registerTool === "function") {
          for (const tool of tools) {
            void ctx.registerTool(tool, { signal: controller.signal });
          }
        } else if (typeof ctx.provideContext === "function") {
          void ctx.provideContext({ tools });
        }
      } catch (err) {
        console.warn("WebMCP registration skipped:", err);
      }
    }

    return () => {
      controller.abort();
      for (const ctx of contexts) {
        if (typeof ctx.unregisterTool === "function") {
          for (const tool of tools) {
            try {
              void ctx.unregisterTool(tool.name);
            } catch {
              // ignore cleanup errors on unload
            }
          }
        }
      }
    };
  }, []);

  return null;
}
