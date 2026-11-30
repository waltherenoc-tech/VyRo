"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useYtSaved, ytSaved } from "@/lib/yt-saved";
import { Skeleton } from "../ui/Skeleton";
import { YouTubeRow, type YouTubeItem } from "./YouTubeResults";

/** Newest videos from the YouTube channels you follow in VYRO. */
export function YtFollowingFeed() {
  const { follows } = useYtSaved();
  const ids = follows.map((f) => f.id).join(",");
  const [items, setItems] = useState<YouTubeItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(20);

  useEffect(() => {
    if (!ids) return;
    let alive = true;
    fetch(`/api/youtube/following?ids=${ids}`)
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const d = (await r.json()) as { channels: { id: string; title: string; avatar: string }[]; items: YouTubeItem[] };
        if (!alive) return;
        ytSaved.updateChannels(d.channels);
        setItems(d.items);
      })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [ids]);

  if (!follows.length) return null;
  return (
    <section>
      <h2 className="mb-4 font-display text-lg font-bold">{tr("YouTube channels you follow")}</h2>
      <div className="no-scrollbar -mx-4 mb-6 flex gap-5 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        {follows.map((c) => (
          <Link key={c.id} href={`/ytc/${c.id}`} className="flex w-20 shrink-0 flex-col items-center gap-2 text-center">
            {c.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.avatar} alt="" className="h-16 w-16 rounded-full bg-graphite object-cover" />
            ) : <span className="grid h-16 w-16 place-items-center rounded-full bg-graphite text-lg font-bold">{(c.title || "?")[0]}</span>}
            <span className="line-clamp-1 text-xs text-fog">{c.title || tr("YouTube")}</span>
          </Link>
        ))}
      </div>
      {failed ? (
        <p className="rounded-xl bg-charcoal p-4 text-sm text-fog">{tr("Couldn't load the newest videos right now. Try again in a moment.")}</p>
      ) : items === null ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : (
        <>
          <div className="space-y-4">{items.slice(0, shown).map((v) => <YouTubeRow key={v.id} item={v} />)}</div>
          {items.length > shown && (
            <button onClick={() => setShown((n) => n + 20)} className="mt-6 inline-flex h-10 items-center rounded-full bg-graphite px-5 text-sm font-semibold hover:bg-steel">{tr("Show more")}</button>
          )}
        </>
      )}
    </section>
  );
}
