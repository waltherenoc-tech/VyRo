import { NextResponse } from "next/server";
import { channelDetails, channelUploads, isYouTubeConfigured } from "@/lib/server/youtube.server";

/** GET → { channel, items, next } for a YouTube channel page. ?page=TOKEN loads more uploads. */
export async function GET(req: Request, ctx: RouteContext<"/api/youtube/channel/[id]">) {
  const { id } = await ctx.params;
  if (!/^UC[\w-]{22}$/.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  if (!isYouTubeConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const page = new URL(req.url).searchParams.get("page") ?? undefined;
  try {
    const [[channel], uploads] = await Promise.all([page ? Promise.resolve([null]) : channelDetails([id]), channelUploads(id, 24, page && /^[\w-]{1,100}$/.test(page) ? page : undefined)]);
    if (!page && !channel) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ channel, ...uploads }, { headers: { "Cache-Control": "public, s-maxage=900" } });
  } catch {
    return NextResponse.json({ error: "youtube_error" }, { status: 502 });
  }
}
