import { NextResponse } from "next/server";
import { isYouTubeConfigured, videoComments } from "@/lib/server/youtube.server";

/** GET ?page=TOKEN → top YouTube comments for a video. */
export async function GET(req: Request, ctx: RouteContext<"/api/youtube/comments/[id]">) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  if (!isYouTubeConfigured()) return NextResponse.json({ items: [], next: null, disabled: false, unavailable: true });
  const page = new URL(req.url).searchParams.get("page") ?? undefined;
  try {
    const data = await videoComments(id, page && /^[\w-]{1,200}$/.test(page) ? page : undefined);
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=900" } });
  } catch {
    return NextResponse.json({ error: "youtube_error" }, { status: 502 });
  }
}
