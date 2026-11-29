/** Helpers for YouTube links. Playback always uses YouTube's official embedded player. */

const ID = /^[A-Za-z0-9_-]{11}$/;

/** Extracts the 11-character video id from any common YouTube URL (watch, youtu.be, shorts, embed, live). */
export function parseYouTubeId(input: string): string | null {
  const raw = input.trim();
  if (ID.test(raw)) return raw;
  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);
      if (m) id = m[2];
    }
  }
  return id && ID.test(id) ? id : null;
}

export const isYouTubeShortUrl = (input: string) => /youtube\.com\/shorts\//i.test(input);

export function youTubeEmbedUrl(id: string, opts: { autoplay?: boolean; mute?: boolean; loop?: boolean; start?: number; jsapi?: boolean; origin?: string } = {}) {
  const p = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" });
  if (opts.start && opts.start > 0) p.set("start", String(Math.floor(opts.start)));
  if (opts.jsapi) p.set("enablejsapi", "1");
  if (opts.origin) p.set("origin", opts.origin);
  if (opts.autoplay) p.set("autoplay", "1");
  if (opts.mute) p.set("mute", "1");
  if (opts.loop) {
    p.set("loop", "1");
    p.set("playlist", id);
  }
  return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
}

export const youTubeThumb = (id: string, size: "hq" | "max" = "hq") =>
  `https://i.ytimg.com/vi/${id}/${size === "max" ? "maxresdefault" : "hqdefault"}.jpg`;
