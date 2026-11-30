"use client";


import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { ExternalLink, Loader2, SearchX } from "lucide-react";
import { formatCount } from "@/lib/format";
import { ytSaved } from "@/lib/yt-saved";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { FollowChannelButton } from "./FollowChannelButton";
import { YouTubeRow, type YouTubeItem } from "./YouTubeResults";

interface Channel { id: string; title: string; handle: string; avatar: string; banner: string; subscribers: number; videos: number; description: string }

/** A YouTube channel inside VYRO: header, Follow button and newest videos. */
export function YouTubeChannelView({ id }: { id: string }) {
  const [channel, setChannel] = useState<Channel | null | "missing">(null);
  const [items, setItems] = useState<YouTubeItem[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/youtube/channel/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const d = (await r.json()) as { channel: Channel; items: YouTubeItem[]; next: string | null };
        if (!alive) return;
        setChannel(d.channel);
        setItems(d.items);
        setNext(d.next);
        ytSaved.updateChannels([{ id: d.channel.id, title: d.channel.title, avatar: d.channel.avatar }]);
      })
      .catch(() => alive && setChannel("missing"));
    return () => { alive = false; };
  }, [id]);

  async function loadMore() {
    if (!next) return;
    setMore(true);
    try {
      const d = (await (await fetch(`/api/youtube/channel/${id}?page=${encodeURIComponent(next)}`)).json()) as { items: YouTubeItem[]; next: string | null };
      setItems((x) => [...x, ...d.items]);
      setNext(d.next);
    } finally {
      setMore(false);
    }
  }

  if (channel === "missing") return <div className="mx-auto max-w-3xl px-4 py-10"><EmptyState icon={SearchX} title={tr("Channel not available")} body={tr("This YouTube channel couldn't be loaded. Try again later.")} /></div>;

  return (
    <div className="mx-auto max-w-[1100px] pb-10">
      {channel?.banner ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${channel.banner}=w1280-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj`} alt="" className="aspect-[6/1] w-full object-cover sm:rounded-b-2xl" />
      ) : null}
      <div className="px-4 sm:px-6">
        <div className="mt-5 flex flex-wrap items-center gap-4">
          {channel ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={channel.avatar} alt="" className="h-16 w-16 rounded-full bg-graphite object-cover sm:h-20 sm:w-20" />
          ) : <Skeleton className="h-16 w-16 rounded-full sm:h-20 sm:w-20" />}
          <div className="min-w-0 flex-1">
            {channel ? (
              <>
                <h1 className="truncate font-display text-2xl font-bold sm:text-3xl">{channel.title}</h1>
                <p className="mt-0.5 text-sm text-fog">{[channel.handle, channel.subscribers ? `${formatCount(channel.subscribers)} subscribers` : "", channel.videos ? `${formatCount(channel.videos)} videos` : ""].filter(Boolean).join(" · ")}</p>
              </>
            ) : <div className="space-y-2"><Skeleton className="h-7 w-48" /><Skeleton className="h-4 w-32" /></div>}
          </div>
          {channel && (
            <div className="flex gap-2">
              <FollowChannelButton channel={{ id: channel.id, title: channel.title, avatar: channel.avatar }} />
              <a href={`https://www.youtube.com/channel/${channel.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
                {tr("YouTube")}{" "}<ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
        {channel?.description && <p className="mt-3 line-clamp-2 max-w-3xl text-sm text-fog">{channel.description}</p>}

        <h2 className="mb-4 mt-8 font-display text-lg font-bold">{tr("Latest videos")}</h2>
        <div className="space-y-4">
          {!channel ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full" />) : items.map((v) => <YouTubeRow key={v.id} item={v} />)}
        </div>
        {next && (
          <button onClick={loadMore} disabled={more} className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-graphite px-5 text-sm font-semibold hover:bg-steel">
            {more && <Loader2 className="h-4 w-4 animate-spin" />}{tr("Load more")}
          </button>
        )}
      </div>
    </div>
  );
}
