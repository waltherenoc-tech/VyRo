"use client";


import { tr } from "@/lib/i18n";
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, MessageSquareOff, ThumbsUp } from "lucide-react";
import { formatCount, timeAgo } from "@/lib/format";

interface Item { id: string; author: string; authorAvatar: string; authorChannelUrl: string; text: string; likes: number; replies: number; publishedAt: string }

/** Top comments of a YouTube video, read from YouTube (replying happens on YouTube). */
export function YouTubeComments({ videoId }: { videoId: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [state, setState] = useState<"ok" | "disabled" | "error" | "unavailable">("ok");
  const [more, setMore] = useState(false);

  const load = useCallback(async (page?: string) => {
    const r = await fetch(`/api/youtube/comments/${videoId}${page ? `?page=${encodeURIComponent(page)}` : ""}`);
    if (!r.ok) throw new Error();
    return (await r.json()) as { items: Item[]; next: string | null; disabled: boolean; unavailable?: boolean };
  }, [videoId]);

  useEffect(() => {
    let alive = true;
    load()
      .then((d) => {
        if (!alive) return;
        setItems(d.items);
        setNext(d.next);
        setState(d.unavailable ? "unavailable" : d.disabled ? "disabled" : "ok");
      })
      .catch(() => alive && (setItems([]), setState("error")));
    return () => { alive = false; };
  }, [load]);

  async function loadMore() {
    if (!next) return;
    setMore(true);
    try {
      const d = await load(next);
      setItems((x) => [...(x ?? []), ...d.items]);
      setNext(d.next);
    } finally {
      setMore(false);
    }
  }

  const yt = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <section aria-label={tr("Comments")} className="mt-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">{tr("Comments")}</h2>
        <a href={yt} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-fog hover:text-paper">
          {tr("Comment on YouTube")}{" "}<ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {items === null ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <div key={i} className="flex gap-3"><div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-graphite" /><div className="flex-1 space-y-2"><div className="h-3 w-1/3 animate-pulse rounded bg-graphite" /><div className="h-3 w-4/5 animate-pulse rounded bg-graphite" /></div></div>)}</div>
      ) : items.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl bg-charcoal p-4 text-sm text-fog">
          <MessageSquareOff className="h-5 w-5 shrink-0" />
          {state === "disabled" ? tr("Comments are turned off for this video.") : state === "unavailable" ? tr("Comments will show here once the YouTube connection is set up.") : state === "error" ? tr("Couldn't load comments right now.") : tr("No comments yet.")}
        </div>
      ) : (
        <ul className="space-y-5">
          {items.map((c) => (
            <li key={c.id} className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.authorAvatar} alt="" referrerPolicy="no-referrer" loading="lazy" className="h-9 w-9 shrink-0 rounded-full bg-graphite object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px]">
                  <span className="font-semibold">{c.author}</span>
                  <span className="ml-2 text-fog" suppressHydrationWarning>{timeAgo(c.publishedAt)}</span>
                </p>
                <p className="mt-0.5 whitespace-pre-line break-words text-[14px] leading-relaxed">{c.text}</p>
                <p className="mt-1.5 flex items-center gap-4 text-xs text-fog">
                  <span className="inline-flex items-center gap-1.5"><ThumbsUp className="h-3.5 w-3.5" />{c.likes > 0 ? formatCount(c.likes) : ""}</span>
                  {c.replies > 0 && <a href={yt} target="_blank" rel="noopener noreferrer" className="font-semibold text-volt hover:underline">{c.replies === 1 ? tr("1 reply") : tr("{n} replies", { n: c.replies })}</a>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {next && (
        <button onClick={loadMore} disabled={more} className="mt-5 inline-flex h-9 items-center gap-2 rounded-full bg-graphite px-4 text-sm font-semibold hover:bg-steel">
          {more && <Loader2 className="h-4 w-4 animate-spin" />}{tr("Show more comments")}
        </button>
      )}
    </section>
  );
}
