import { NextRequest, NextResponse } from "next/server";
import {
  AGENT_TOOL_DESCRIPTORS,
  buildLlmsTxt,
  buildMcpServerCard,
  executeReadOnlyAgentTool,
} from "@/lib/agent/content";
import { siteConfig } from "@/config/site";
import { checkRateLimit, getClientIp } from "@/lib/security/apiGuard";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
};

function rpcResult(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, result },
    { status: 200, headers: CORS_HEADERS }
  );
}

function rpcError(
  id: string | number | null | undefined,
  code: number,
  message: string,
  status: number = 400
) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status, headers: CORS_HEADERS }
  );
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export function GET() {
  return NextResponse.json(buildMcpServerCard(), {
    status: 200,
    headers: CORS_HEADERS,
  });
}

export async function POST(req: NextRequest) {
  const rate = checkRateLimit(`mcp:${getClientIp(req)}`, 60, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32000, message: "Rate limit exceeded" },
      },
      {
        status: 429,
        headers: {
          ...CORS_HEADERS,
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, "Parse error: invalid JSON payload", 400);
  }

  if (!body || typeof body !== "object" || typeof body.method !== "string") {
    return rpcError(body?.id, -32600, "Invalid Request", 400);
  }

  const { id, method, params = {} } = body;

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: "2025-06-18",
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
        },
        serverInfo: {
          name: "pranayama-times",
          title: "Pranayama Times",
          version: "1.0.0",
        },
      });

    case "notifications/initialized":
      return new NextResponse(null, { status: 202, headers: CORS_HEADERS });

    case "ping":
      return rpcResult(id, {});

    case "tools/list":
      return rpcResult(id, { tools: AGENT_TOOL_DESCRIPTORS });

    case "tools/call": {
      const toolName = typeof params.name === "string" ? params.name : "";
      const toolArgs =
        params.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};

      const output = await executeReadOnlyAgentTool(toolName, toolArgs);
      if (output === null) {
        return rpcError(id, -32602, `Unknown tool: ${toolName}`, 400);
      }

      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
        structuredContent: output,
      });
    }

    case "resources/list":
      return rpcResult(id, {
        resources: [
          {
            uri: `${siteConfig.url.replace(/\/+$/, "")}/llms.txt`,
            name: "llms-txt",
            description: "Site summary and curated content index for LLMs",
            mimeType: "text/plain",
          },
        ],
      });

    case "resources/read": {
      const uri = typeof params.uri === "string" ? params.uri : "";
      if (!uri.endsWith("/llms.txt")) {
        return rpcError(id, -32602, `Unknown resource URI: ${uri}`, 404);
      }
      const text = await buildLlmsTxt();
      return rpcResult(id, {
        contents: [{ uri, mimeType: "text/plain", text }],
      });
    }

    default:
      return rpcError(id, -32601, `Method not found: ${method}`, 404);
  }
}
