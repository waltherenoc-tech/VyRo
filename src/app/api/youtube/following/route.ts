import { NextResponse } from "next/server";
import { channelDetails, followingFeed, isYouTubeConfigured } from "@/lib/server/youtube.server";

/** GET ?ids=UC..,UC.. → { channels, items }: details and newest uploads of the channels you follow. */
export async function GET(req: Request) {
  if (!isYouTubeConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^UC[\w-]{22}$/.test(x)).slice(0, 60);
  if (!ids.length) return NextResponse.json({ channels: [], items: [] });
  try {
    const [channels, items] = await Promise.all([channelDetails(ids.slice(0, 50)), followingFeed(ids)]);
    return NextResponse.json({ channels, items }, { headers: { "Cache-Control": "public, s-maxage=600" } });
  } catch {
    return NextResponse.json({ error: "youtube_error" }, { status: 502 });
  }
}
