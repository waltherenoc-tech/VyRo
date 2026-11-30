"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { formatDuration, formatViews, timeAgo } from "@/lib/format";
import { Skeleton } from "../ui/Skeleton";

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

function YouTubeBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded bg-[#ff0033] px-1.5 py-0.5 text-[10px] font-bold text-white" title={tr("Plays from YouTube")}>
      <svg viewBox="0 0 24 24" className="h-2.5 w-2.5 fill-current" aria-hidden><path d="M8 5v14l11-7z" /></svg>{tr("YouTube")}
    </span>
  );
}

export function YouTubeRow({ item }: { item: YouTubeItem }) {
  return (
    <article className="group flex gap-3 sm:gap-4">
      <Link href={`/yt/${item.id}`} className="relative aspect-video w-[44%] max-w-[360px] shrink-0 overflow-hidden rounded-[var(--radius-thumb)] bg-charcoal sm:w-[40%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        {item.isLive ? (
          <span className="absolute bottom-1.5 right-1.5 rounded-md bg-danger px-1.5 py-0.5 text-[11px] font-bold text-black">{tr("LIVE")}</span>
        ) : item.durationSec > 0 ? (
          <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-[12px] font-semibold tabular-nums">{formatDuration(item.durationSec)}</span>
        ) : null}
      </Link>
      <div className="min-w-0 flex-1 py-0.5">
        <Link href={`/yt/${item.id}`}>
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug sm:text-base">{item.title}</h3>
        </Link>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-fog">
          {item.views > 0 && <span>{formatViews(item.views)}</span>}
          {item.publishedAt && <span suppressHydrationWarning>{timeAgo(item.publishedAt)}</span>}
        </p>
        <p className="mt-2 flex items-center gap-2 text-[13px] text-fog">
          <YouTubeBadge />
          {item.channelId ? <Link href={`/ytc/${item.channelId}`} className="truncate hover:text-paper">{item.channel}</Link> : <span className="truncate">{item.channel}</span>}
        </p>
        <p className="mt-2 hidden line-clamp-2 text-[13px] text-mist sm:block">{item.description.split("\n")[0]}</p>
      </div>
    </article>
  );
}

const MSG: Record<string, string> = {
  not_configured: "YouTube search turns on when YOUTUBE_API_KEY is added to the server.",
  quota: "YouTube search reached today's limit. It resets every 24 hours.",
  youtube_error: "YouTube didn't respond. Try again in a moment.",
};

/** Results from all of YouTube for a query, with "Load more". */
export function YouTubeResults({ query, duration = "any", order = "relevance", onItems }: { query: string; duration?: string; order?: string; onItems?: (items: YouTubeItem[]) => void }) {
  const [items, setItems] = useState<YouTubeItem[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let alive = true;
    const p = new URLSearchParams({ q: query, duration, order });
    fetch(`/api/youtube/search?${p}`)
      .then(async (r) => {
        const d = await r.json();
        if (!alive) return;
        if (!r.ok) {
          setError(tr(MSG[d.error] ?? MSG.youtube_error));
          setItems([]);
          return;
        }
        setError("");
        setItems(d.items);
        onItems?.(d.items);
        setNext(d.nextPageToken);
      })
      .catch(() => alive && (setError(MSG.youtube_error), setItems([])));
    return () => {
      alive = false;
    };
  }, [query, duration, order, onItems]);

  async function more() {
    if (!next) return;
    setLoadingMore(true);
    const p = new URLSearchParams({ q: query, duration, order, pageToken: next });
    const d = await fetch(`/api/youtube/search?${p}`).then((r) => r.json()).catch(() => null);
    setLoadingMore(false);
    if (d?.items) {
      setItems((xs) => [...(xs ?? []), ...d.items.filter((i: YouTubeItem) => !xs?.some((x) => x.id === i.id))]);
      setNext(d.nextPageToken);
    }
  }

  if (items === null)
    return <div className="space-y-5">{Array.from({ length: 4 }, (_, i) => <div key={i} className="flex gap-4"><Skeleton className="aspect-video w-[40%] max-w-[360px]" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div></div>)}</div>;
  if (error) return <p className="rounded-xl border border-steel bg-charcoal px-4 py-3 text-sm text-fog">{error}</p>;
  if (!items.length) return <p className="text-sm text-fog">{tr("No YouTube results.")}</p>;
  return (
    <div className="space-y-5">
      {items.map((it) => <YouTubeRow key={it.id} item={it} />)}
      {next && (
        <button onClick={more} disabled={loadingMore} className="mx-auto flex h-10 items-center gap-2 rounded-full border border-steel px-5 text-sm font-semibold hover:bg-graphite">
          {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}{tr("Load more from YouTube")}
        </button>
      )}
    </div>
  );
}
