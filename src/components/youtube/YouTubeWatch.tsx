"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, ExternalLink, Loader2, Plus, SearchX, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { useSession } from "@/lib/store/session";
import { authedFetch } from "@/lib/services/remote";
import { shareLink } from "@/lib/share";
import { formatCount, formatViews, timeAgo, cn } from "@/lib/format";
import { Player } from "../watch/Player";
import { setResumeMeta } from "@/lib/resume";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { useToast } from "../ui/Toast";
import { YouTubeResults, type YouTubeItem } from "./YouTubeResults";
import { WatchOnTv } from "./WatchOnTv";
import { YouTubeComments } from "./YouTubeComments";
import { FollowChannelButton } from "./FollowChannelButton";
import { StickyPlayer } from "../watch/StickyPlayer";
import { CommentsDrawer } from "../watch/CommentsDrawer";
import { CommentsButton, NextButton } from "../watch/WatchExtras";
import { AutoplayToggle } from "../watch/AutoplayToggle";
import { useYtSaved, ytSaved } from "@/lib/yt-saved";

/** Watch page for any YouTube video, played with YouTube's official embedded player. */
export function YouTubeWatch({ id }: { id: string }) {
  const { user, mode } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [item, setItem] = useState<YouTubeItem | null | "missing">(null);
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [related, setRelated] = useState<YouTubeItem[]>([]);
  const saved = useYtSaved();
  const next = related.find((v) => v.id !== id && !v.isLive);
  useEffect(() => {
    if (item && item !== "missing") setResumeMeta(`yt:${id}`, { title: item.title, thumbnail: item.thumbnail, channel: item.channel });
  }, [id, item]);
  const meta = item && item !== "missing" ? { id, title: item.title, channel: item.channel, thumbnail: item.thumbnail, durationSec: item.durationSec } : null;
  const liked = saved.liked.some((x) => x.id === id);
  const disliked = saved.disliked.includes(id);
  const inLater = saved.later.some((x) => x.id === id);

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
    if (res.ok) toast(tr("Added to your VYRO channel"), { action: { label: tr("View"), onClick: () => router.push(`/watch/${d.videoId}`) } });
    else if (d.error === "already_added") toast(tr("Already on your channel"), { tone: "info" });
    else toast(tr("Couldn't add it. Try again."), { tone: "error" });
  }

  if (item === "missing")
    return <EmptyState icon={SearchX} title={tr("This video isn't available")} body={tr("It may be private, removed, or not allowed to play outside YouTube.")} action={<Link href="/" className="inline-flex h-10 items-center rounded-full bg-volt px-5 text-sm font-semibold text-volt-ink">{tr("Back to Home")}</Link>} />;

  return (
    <div className="mx-auto flex max-w-[1760px] flex-col gap-6 sm:px-6 sm:pt-4 xl:flex-row">
      <div className="min-w-0 flex-1">
        <StickyPlayer next={next ? { href: `/yt/${next.id}`, title: next.title, thumbnail: next.thumbnail, channel: next.channel } : null}>
          <Player source={{ kind: "youtube", url: id, isSample: false }} poster="" title={item?.title ?? tr("YouTube video")} resumeId={`yt:${id}`} />
        </StickyPlayer>
        <div className="px-4 sm:px-0">
          {!item ? (
            <div className="mt-4 space-y-3"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/3" /></div>
          ) : (
            <>
              <h1 className="mt-4 font-display text-[20px] font-bold leading-snug tracking-[-0.015em] sm:text-[22px]">{item.title}</h1>
              <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <Link href={item.channelId ? `/ytc/${item.channelId}` : "#"} className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#ff0033] text-white"><svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden><path d="M8 5v14l11-7z" /></svg></span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{item.channel}</span>
                      <span className="block text-xs text-fog">{tr("On YouTube")}</span>
                    </span>
                  </Link>
                  {item.channelId && <FollowChannelButton channel={{ id: item.channelId, title: item.channel, avatar: "" }} />}
                </div>
                <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                  <div className="flex shrink-0 overflow-hidden rounded-full bg-graphite">
                    <button onClick={() => meta && ytSaved.toggleLike(meta)} aria-pressed={liked} aria-label={tr("Like")} className="flex h-9 items-center gap-2 pl-3.5 pr-3 text-sm font-semibold hover:bg-steel">
                      <ThumbsUp className={cn("h-[18px] w-[18px]", liked && "fill-volt text-volt")} />
                      {item.likes > 0 ? formatCount(item.likes + (liked ? 1 : 0)) : liked ? tr("Liked") : tr("Like")}
                    </button>
                    <span className="my-2 w-px bg-steel" />
                    <button onClick={() => ytSaved.toggleDislike(id)} aria-pressed={disliked} aria-label={tr("Dislike")} className="flex h-9 items-center px-3 hover:bg-steel">
                      <ThumbsDown className={cn("h-[18px] w-[18px]", disliked && "fill-paper")} />
                    </button>
                  </div>
                  <CommentsButton />
                  <button onClick={() => { if (!meta) return; const on = ytSaved.toggleLater(meta); toast(on ? tr("Saved to Watch Later") : tr("Removed from Watch Later")); }} aria-pressed={inLater} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
                    <Bookmark className={cn("h-[18px] w-[18px]", inLater && "fill-volt text-volt")} />{inLater ? tr("Saved") : tr("Save")}
                  </button>
                  <NextButton href={next ? `/yt/${next.id}` : undefined} />
                  <AutoplayToggle />
                  {mode === "supabase" && user && (
                    <button onClick={addToChannel} disabled={adding} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-volt px-4 text-sm font-semibold text-volt-ink">
                      {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{tr("Add to my channel")}
                    </button>
                  )}
                  <button onClick={async () => { const r = await shareLink(`/yt/${id}`, item.title); if (r === "copied") toast(tr("Link copied")); }} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
                    <Share2 className="h-[18px] w-[18px]" />{tr("Share")}
                  </button>
                  <WatchOnTv videoId={id} />
                  <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
                    <ExternalLink className="h-[18px] w-[18px]" />{tr("Open on YouTube")}
                  </a>
                </div>
              </div>
              <div className="mt-4 rounded-xl bg-charcoal p-3.5 text-sm">
                <p className="font-semibold">
                  {item.views > 0 && <>{formatViews(item.views)}</>}
                  {item.publishedAt && <span className="ml-2" suppressHydrationWarning>{timeAgo(item.publishedAt)}</span>}
                  {item.likes > 0 && <span className="ml-2 text-fog">{formatCount(item.likes)} {tr("likes")}</span>}
                </p>
                {item.description && (
                  <>
                    <p className={cn("mt-1.5 whitespace-pre-line break-words leading-relaxed text-paper/90", !expanded && "line-clamp-3")}>{item.description}</p>
                    <button onClick={() => setExpanded((e) => !e)} className="mt-1.5 font-semibold hover:text-volt">{expanded ? tr("Show less") : tr("Show more")}</button>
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
      <aside aria-label={tr("More like this")} className="px-4 sm:px-0 xl:w-[440px] xl:shrink-0">
        <h2 className="mb-3 font-display text-lg font-bold">{tr("More like this")}</h2>
        {item && item.channel ? <YouTubeResults query={item.channel} onItems={setRelated} /> : <Skeleton className="h-40 w-full" />}
      </aside>
    </div>
  );
}
