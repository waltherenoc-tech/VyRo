import { NextResponse } from "next/server";
import { isYouTubeConfigured, searchYouTube } from "@/lib/server/youtube.server";

export async function GET(req: Request) {
  if (!isYouTubeConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 120);
  if (!q) return NextResponse.json({ items: [], nextPageToken: null });
  const duration = (["any", "short", "medium", "long"].includes(sp.get("duration") ?? "") ? sp.get("duration") : "any") as "any";
  const order = (["relevance", "date", "viewCount"].includes(sp.get("order") ?? "") ? sp.get("order") : "relevance") as "relevance";
  try {
    const result = await searchYouTube(q, { pageToken: sp.get("pageToken") ?? undefined, duration, order });
    return NextResponse.json(result, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (e) {
    const quota = (e as { code?: string }).code === "quota";
    return NextResponse.json({ error: quota ? "quota" : "youtube_error" }, { status: quota ? 429 : 502 });
  }
}
