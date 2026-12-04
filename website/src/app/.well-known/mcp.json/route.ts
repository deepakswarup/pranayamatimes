import { NextResponse } from "next/server";
import { buildMcpServerCard } from "@/lib/agent/content";

export const revalidate = 3600;

export function GET() {
  return NextResponse.json(buildMcpServerCard(), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
