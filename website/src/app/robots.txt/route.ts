import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";

export const revalidate = 3600;

export function GET() {
  const baseUrl = siteConfig.url.replace(/\/+$/, "");

  const body = [
    "User-agent: *",
    "Allow: /",
    "Allow: /api/mcp",
    "Disallow: /api/",
    "Content-Signal: ai-train=yes, search=yes, ai-input=yes",
    "",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    "",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
