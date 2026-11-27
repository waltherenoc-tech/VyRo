import { NextResponse } from "next/server";
import { isYouTubeConfigured, videoDetails } from "@/lib/server/youtube.server";

export async function GET(_req: Request, ctx: RouteContext<"/api/youtube/video/[id]">) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  // Without an API key the page still works: it plays the video and shows what oEmbed returns.
  if (!isYouTubeConfigured()) {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
    if (!res.ok) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const o = (await res.json()) as { title: string; author_name: string };
    return NextResponse.json({ id, title: o.title, channel: o.author_name, channelId: "", publishedAt: "", thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, durationSec: 0, views: 0, likes: 0, description: "", isLive: false });
  }
  try {
    const [item] = await videoDetails([id]);
    if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(item, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  } catch {
    return NextResponse.json({ error: "youtube_error" }, { status: 502 });
  }
}
