import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/supabase/admin.server";
import { getUserIdFromRequest } from "@/lib/supabase/auth.server";
import { channelOf } from "@/lib/server/videos.server";
import { isMember } from "@/lib/billing/stripe.server";
import { isYouTubeShortUrl, parseYouTubeId, youTubeThumb } from "@/lib/streaming/youtube";
import { CATEGORIES } from "@/lib/types";

interface OEmbed {
  title: string;
  author_name: string;
  author_url: string;
}

/** Looks up a YouTube video's public title/author. Fails for private, deleted or non-embeddable videos. */
async function oembed(id: string): Promise<OEmbed | null> {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { cache: "no-store" });
  return res.ok ? ((await res.json()) as OEmbed) : null;
}

/** GET ?url=… → preview (title, author, thumbnail) before publishing. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url") ?? "";
  const id = parseYouTubeId(url);
  if (!id) return NextResponse.json({ error: "invalid_url" }, { status: 400 });
  const info = await oembed(id);
  if (!info) return NextResponse.json({ error: "not_embeddable" }, { status: 404 });
  return NextResponse.json({ id, title: info.title, author: info.author_name, authorUrl: info.author_url, thumbnail: youTubeThumb(id), isShort: isYouTubeShortUrl(url) });
}

/** POST: publish a YouTube video on the caller's channel. Playback uses YouTube's embedded player. */
export async function POST(req: Request) {
  const admin = getAdmin();
  if (!admin) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const userId = await getUserIdFromRequest(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(await isMember(admin, userId))) return NextResponse.json({ error: "members_only" }, { status: 402 });

  let body: { url?: unknown; title?: unknown; description?: unknown; category?: unknown; visibility?: unknown; isShort?: unknown; madeForKids?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const url = typeof body.url === "string" ? body.url : "";
  const id = parseYouTubeId(url);
  if (!id) return NextResponse.json({ error: "invalid_url" }, { status: 400 });
  const info = await oembed(id);
  if (!info) return NextResponse.json({ error: "not_embeddable" }, { status: 404 });

  const channelId = await channelOf(admin, userId);
  if (!channelId) return NextResponse.json({ error: "no_channel" }, { status: 400 });

  const { data: existing } = await admin.from("videos").select("id").eq("channel_id", channelId).eq("provider", "youtube").eq("playback_id", id).maybeSingle();
  if (existing) return NextResponse.json({ error: "already_added", videoId: existing.id }, { status: 409 });

  const title = (typeof body.title === "string" && body.title.trim() ? body.title.trim() : info.title).slice(0, 100);
  const userDesc = typeof body.description === "string" ? body.description.slice(0, 4500) : "";
  const description = `${userDesc}${userDesc ? "\n\n" : ""}Originally published on YouTube by ${info.author_name}.`.slice(0, 5000);
  const categoryIdx = CATEGORIES.indexOf(body.category as (typeof CATEGORIES)[number]);
  const visibility = ["public", "unlisted", "private"].includes(body.visibility as string) ? (body.visibility as string) : "public";

  const { data: video, error } = await admin
    .from("videos")
    .insert({
      channel_id: channelId,
      title,
      description,
      category_id: categoryIdx >= 0 ? categoryIdx + 1 : null,
      visibility,
      is_short: Boolean(body.isShort) || isYouTubeShortUrl(url),
      made_for_kids: Boolean(body.madeForKids),
      provider: "youtube",
      playback_id: id,
      thumbnail_url: youTubeThumb(id),
      status: "processing",
    })
    .select("id")
    .single();
  if (error || !video) return NextResponse.json({ error: "db_error" }, { status: 500 });
  // Flip to ready in a second step so the publish trigger sets published_at and notifies subscribers.
  await admin.from("videos").update({ status: "ready" }).eq("id", video.id);
  return NextResponse.json({ videoId: video.id }, { status: 201 });
}
