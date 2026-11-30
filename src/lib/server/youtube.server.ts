import "server-only";

/**
 * YouTube Data API v3 (server-only; the key never reaches the browser).
 * Quota: search costs 100 units, video details 1 unit; the free daily quota is 10,000 units.
 * Responses are cached for an hour so repeated searches don't spend quota.
 */
const API = "https://www.googleapis.com/youtube/v3";

export interface YouTubeItem {
  id: string;
  title: string;
  channel: string;
  channelId: string;
  publishedAt: string;
  thumbnail: string;
  durationSec: number;
  views: number;
  likes: number;
  description: string;
  isLive: boolean;
}

export const isYouTubeConfigured = () => Boolean(process.env.YOUTUBE_API_KEY);

function key() {
  const k = process.env.YOUTUBE_API_KEY;
  if (!k) throw new Error("YOUTUBE_API_KEY is not configured");
  return k;
}

/** ISO 8601 duration (PT1H2M3S) → seconds. */
export function parseDuration(iso: string): number {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  const [, d, h, mi, s] = m.map((x) => Number(x ?? 0));
  return d * 86400 + h * 3600 + mi * 60 + s;
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

interface ApiVideo {
  id: string;
  snippet: { title: string; channelTitle: string; channelId: string; publishedAt: string; description: string; liveBroadcastContent: string; thumbnails: Record<string, { url: string }> };
  contentDetails?: { duration: string };
  statistics?: { viewCount?: string; likeCount?: string };
}

function toItem(v: ApiVideo): YouTubeItem {
  const t = v.snippet.thumbnails;
  return {
    id: v.id,
    title: decode(v.snippet.title),
    channel: decode(v.snippet.channelTitle),
    channelId: v.snippet.channelId,
    publishedAt: v.snippet.publishedAt,
    thumbnail: (t.maxres ?? t.high ?? t.medium ?? t.default)?.url ?? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
    durationSec: v.contentDetails ? parseDuration(v.contentDetails.duration) : 0,
    views: Number(v.statistics?.viewCount ?? 0),
    likes: Number(v.statistics?.likeCount ?? 0),
    description: decode(v.snippet.description ?? ""),
    isLive: v.snippet.liveBroadcastContent === "live",
  };
}

export async function videoDetails(ids: string[]): Promise<YouTubeItem[]> {
  if (!ids.length) return [];
  const url = `${API}/videos?part=snippet,contentDetails,statistics&id=${ids.join(",")}&key=${key()}`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`YouTube videos failed with ${res.status}`);
  const data = (await res.json()) as { items: ApiVideo[] };
  // Keep the order of the ids we asked for.
  const by = new Map(data.items.map((v) => [v.id, toItem(v)]));
  return ids.map((id) => by.get(id)).filter((x): x is YouTubeItem => Boolean(x));
}

export async function searchYouTube(q: string, opts: { pageToken?: string; duration?: "any" | "short" | "medium" | "long"; order?: "relevance" | "date" | "viewCount" } = {}) {
  const p = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "20",
    q,
    safeSearch: "moderate",
    videoEmbeddable: "true",
    order: opts.order ?? "relevance",
    key: key(),
  });
  if (opts.pageToken) p.set("pageToken", opts.pageToken);
  if (opts.duration && opts.duration !== "any") p.set("videoDuration", opts.duration);
  const res = await fetch(`${API}/search?${p}`, { next: { revalidate: 3600 } });
  if (res.status === 403) throw Object.assign(new Error("quota"), { code: "quota" });
  if (!res.ok) throw new Error(`YouTube search failed with ${res.status}`);
  const data = (await res.json()) as { items: { id: { videoId: string } }[]; nextPageToken?: string };
  const items = await videoDetails(data.items.map((i) => i.id.videoId).filter(Boolean));
  return { items, nextPageToken: data.nextPageToken ?? null };
}

export interface YouTubeComment {
  id: string;
  author: string;
  authorAvatar: string;
  authorChannelUrl: string;
  text: string;
  likes: number;
  replies: number;
  publishedAt: string;
}

/** Top comments of a video (1 quota unit). Returns [] when comments are turned off. */
export async function videoComments(id: string, pageToken?: string): Promise<{ items: YouTubeComment[]; next: string | null; disabled: boolean }> {
  const p = new URLSearchParams({ part: "snippet", videoId: id, maxResults: "20", order: "relevance", textFormat: "plainText", key: key() });
  if (pageToken) p.set("pageToken", pageToken);
  const res = await fetch(`${API}/commentThreads?${p}`, { next: { revalidate: 900 } });
  if (res.status === 403) return { items: [], next: null, disabled: true };
  if (!res.ok) throw new Error(`YouTube comments ${res.status}`);
  const j = (await res.json()) as {
    nextPageToken?: string;
    items?: { id: string; snippet: { totalReplyCount: number; topLevelComment: { snippet: { authorDisplayName: string; authorProfileImageUrl: string; authorChannelUrl: string; textOriginal?: string; textDisplay: string; likeCount: number; publishedAt: string } } } }[];
  };
  return {
    next: j.nextPageToken ?? null,
    disabled: false,
    items: (j.items ?? []).map((t) => {
      const c = t.snippet.topLevelComment.snippet;
      return {
        id: t.id,
        author: c.authorDisplayName,
        authorAvatar: c.authorProfileImageUrl,
        authorChannelUrl: c.authorChannelUrl,
        text: c.textOriginal ?? decode(c.textDisplay),
        likes: c.likeCount,
        replies: t.snippet.totalReplyCount,
        publishedAt: c.publishedAt,
      };
    }),
  };
}

export interface YouTubeChannel { id: string; title: string; handle: string; avatar: string; banner: string; subscribers: number; videos: number; description: string }

/** Channel details for up to 50 channel ids (1 quota unit). */
export async function channelDetails(ids: string[]): Promise<YouTubeChannel[]> {
  const list = ids.filter((x) => /^UC[\w-]{22}$/.test(x)).slice(0, 50);
  if (!list.length) return [];
  const p = new URLSearchParams({ part: "snippet,statistics,brandingSettings", id: list.join(","), maxResults: "50", key: key() });
  const res = await fetch(`${API}/channels?${p}`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`YouTube channels ${res.status}`);
  const j = (await res.json()) as {
    items?: { id: string; snippet: { title: string; customUrl?: string; description: string; thumbnails: Record<string, { url: string }> }; statistics?: { subscriberCount?: string; videoCount?: string }; brandingSettings?: { image?: { bannerExternalUrl?: string } } }[];
  };
  return (j.items ?? []).map((c) => ({
    id: c.id,
    title: decode(c.snippet.title),
    handle: c.snippet.customUrl ?? "",
    avatar: (c.snippet.thumbnails.high ?? c.snippet.thumbnails.medium ?? c.snippet.thumbnails.default)?.url ?? "",
    banner: c.brandingSettings?.image?.bannerExternalUrl ?? "",
    subscribers: Number(c.statistics?.subscriberCount ?? 0),
    videos: Number(c.statistics?.videoCount ?? 0),
    description: c.snippet.description ?? "",
  }));
}

/** A channel's newest uploads (2 quota units; cached 15 minutes per channel). */
export async function channelUploads(channelId: string, max = 12, pageToken?: string): Promise<{ items: YouTubeItem[]; next: string | null }> {
  if (!/^UC[\w-]{22}$/.test(channelId)) return { items: [], next: null };
  const p = new URLSearchParams({ part: "contentDetails", playlistId: `UU${channelId.slice(2)}`, maxResults: String(Math.min(50, max)), key: key() });
  if (pageToken) p.set("pageToken", pageToken);
  const res = await fetch(`${API}/playlistItems?${p}`, { next: { revalidate: 900 } });
  if (res.status === 404) return { items: [], next: null };
  if (!res.ok) throw new Error(`YouTube uploads ${res.status}`);
  const j = (await res.json()) as { nextPageToken?: string; items?: { contentDetails: { videoId: string } }[] };
  const ids = (j.items ?? []).map((i) => i.contentDetails.videoId);
  const items = ids.length ? await videoDetails(ids) : [];
  const order = new Map(ids.map((id, i) => [id, i]));
  items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return { items, next: j.nextPageToken ?? null };
}

/** Newest videos across several channels, newest first. */
export async function followingFeed(channelIds: string[], perChannel = 6): Promise<YouTubeItem[]> {
  const list = channelIds.filter((x) => /^UC[\w-]{22}$/.test(x)).slice(0, 60);
  const all = await Promise.all(list.map((id) => channelUploads(id, perChannel).then((r) => r.items).catch(() => [] as YouTubeItem[])));
  return all.flat().filter((v) => !v.isLive || v.durationSec > 0).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 80);
}
