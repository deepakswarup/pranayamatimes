import { NextResponse } from "next/server";
import { buildLlmsTxt } from "@/lib/agent/content";

export const revalidate = 3600;

export async function GET() {
  const markdown = await buildLlmsTxt();

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "X-Robots-Tag": "all",
    },
  });
}
