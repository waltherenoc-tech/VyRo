"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Plus, SearchX, Share2 } from "lucide-react";
import { useSession } from "@/lib/store/session";
import { authedFetch } from "@/lib/services/remote";
import { shareLink } from "@/lib/share";
import { formatCount, formatViews, timeAgo, cn } from "@/lib/format";
import { Player } from "../watch/Player";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { useToast } from "../ui/Toast";
import { YouTubeResults, type YouTubeItem } from "./YouTubeResults";
import { WatchOnTv } from "./WatchOnTv";
import { YouTubeComments } from "./YouTubeComments";
import { StickyPlayer } from "../watch/StickyPlayer";
import { CommentsDrawer } from "../watch/CommentsDrawer";

/** Watch page for any YouTube video, played with YouTube's official embedded player. */
export function YouTubeWatch({ id }: { id: string }) {
  const { user, mode } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [item, setItem] = useState<YouTubeItem | null | "missing">(null);
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/youtube/video/${id}`)
      .then(async (r) => (r.ok ? r.json() : "missing"))
      .then((d) => alive && setItem(d))
      .catch(() => alive && setItem("missing"));
    return () => {
      alive = false;
    };
  }, [id]);

  async function addToChannel() {
    setAdding(true);
    const res = await authedFetch("/api/videos/youtube", { method: "POST", body: JSON.stringify({ url: `https://www.youtube.com/watch?v=${id}` }) });
    const d = await res.json().catch(() => ({}));
    setAdding(false);
    if (res.ok) toast("Added to your VYRO channel", { action: { label: "View", onClick: () => router.push(`/watch/${d.videoId}`) } });
    else if (d.error === "already_added") toast("Already on your channel", { tone: "info" });
    else toast("Couldn't add it. Try again.", { tone: "error" });
  }

  if (item === "missing")
    return <EmptyState icon={SearchX} title="This video isn't available" body="It may be private, removed, or not allowed to play outside YouTube." action={<Link href="/" className="inline-flex h-10 items-center rounded-full bg-volt px-5 text-sm font-semibold text-volt-ink">Back to Home</Link>} />;

  return (
    <div className="mx-auto flex max-w-[1760px] flex-col gap-6 sm:px-6 sm:pt-4 xl:flex-row">
      <div className="min-w-0 flex-1">
        <StickyPlayer>
          <Player source={{ kind: "youtube", url: id, isSample: false }} poster="" title={item?.title ?? "YouTube video"} resumeId={`yt:${id}`} />
        </StickyPlayer>
        <div className="px-4 sm:px-0">
          {!item ? (
            <div className="mt-4 space-y-3"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/3" /></div>
          ) : (
            <>
              <h1 className="mt-4 font-display text-[20px] font-bold leading-snug tracking-[-0.015em] sm:text-[22px]">{item.title}</h1>
              <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#ff0033] text-white"><svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden><path d="M8 5v14l11-7z" /></svg></span>
                  <div>
                    <p className="font-semibold">{item.channel}</p>
                    <p className="text-xs text-fog">On YouTube</p>
                  </div>
                </div>
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                  {mode === "supabase" && user && (
                    <button onClick={addToChannel} disabled={adding} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-volt px-4 text-sm font-semibold text-volt-ink">
                      {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Add to my channel
                    </button>
                  )}
                  <button onClick={async () => { const r = await shareLink(`/yt/${id}`, item.title); if (r === "copied") toast("Link copied"); }} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
                    <Share2 className="h-[18px] w-[18px]" />Share
                  </button>
                  <WatchOnTv videoId={id} />
                  <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
                    <ExternalLink className="h-[18px] w-[18px]" />Open on YouTube
                  </a>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-charcoal p-3.5 text-sm">
                <p className="font-semibold">
                  {item.views > 0 && <>{formatViews(item.views)}</>}
                  {item.publishedAt && <span className="ml-2" suppressHydrationWarning>{timeAgo(item.publishedAt)}</span>}
                  {item.likes > 0 && <span className="ml-2 text-fog">{formatCount(item.likes)} likes</span>}
                </p>
                {item.description && (
                  <>
                    <p className={cn("mt-1.5 whitespace-pre-line break-words leading-relaxed text-paper/90", !expanded && "line-clamp-3")}>{item.description}</p>
                    <button onClick={() => setExpanded((e) => !e)} className="mt-1.5 font-semibold hover:text-volt">{expanded ? "Show less" : "Show more"}</button>
                  </>
                )}
              </div>
              <CommentsDrawer>
                <YouTubeComments videoId={id} />
              </CommentsDrawer>
            </>
          )}
        </div>
      </div>
      <aside aria-label="More like this" className="px-4 sm:px-0 xl:w-[440px] xl:shrink-0">
        <h2 className="mb-3 font-display text-lg font-bold">More like this</h2>
        {item && item.channel ? <YouTubeResults query={item.channel} /> : <Skeleton className="h-40 w-full" />}
      </aside>
    </div>
  );
}
