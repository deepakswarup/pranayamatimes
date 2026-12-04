import { NextRequest, NextResponse } from "next/server";
import { renderPageAsMarkdown } from "@/lib/agent/content";

export async function GET(req: NextRequest) {
  const requestedPath =
    req.headers.get("x-markdown-path") ||
    req.nextUrl.searchParams.get("path") ||
    "/";
  const safePath = requestedPath.startsWith("/") ? requestedPath : "/";

  const { status, markdown } = await renderPageAsMarkdown(safePath);
  const approxTokens = Math.max(1, Math.ceil(markdown.length / 4));

  return new NextResponse(markdown, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      "X-Markdown-Tokens": String(approxTokens),
      "Cache-Control":
        status === 200
          ? "public, s-maxage=3600, stale-while-revalidate=86400"
          : "no-store",
    },
  });
}
