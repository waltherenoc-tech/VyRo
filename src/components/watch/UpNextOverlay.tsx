"use client";


import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, X } from "lucide-react";
import { PLAYER_EVENTS, getAutoplayNext } from "@/lib/player-events";

export interface NextVideo { href: string; title: string; thumbnail?: string; channel?: string }

const SECONDS = 6;

/** When a video ends: "Up next" card over the player, with a countdown when autoplay is on. */
export function UpNextOverlay({ next }: { next?: NextVideo | null }) {
  const router = useRouter();
  const [shown, setShown] = useState(false);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const onEnded = () => {
      if (!next) return;
      setShown(true);
      setLeft(getAutoplayNext() ? SECONDS : null);
    };
    window.addEventListener(PLAYER_EVENTS.ended, onEnded);
    return () => window.removeEventListener(PLAYER_EVENTS.ended, onEnded);
  }, [next]);

  useEffect(() => {
    if (left === null || !shown || !next) return;
    if (left <= 0) { router.push(next.href); return; }
    const t = setTimeout(() => setLeft((n) => (n === null ? null : n - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, shown, next, router]);

  if (!shown || !next) return null;
  const pct = left === null ? 0 : ((SECONDS - left) / SECONDS) * 100;
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/90 p-3 text-white backdrop-blur-sm">
      <div className="flex w-full max-w-md items-center gap-3 sm:gap-4">
        {next.thumbnail && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={next.thumbnail} alt="" className="hidden aspect-video w-36 rounded-lg object-cover sm:block" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase text-white/60">{left !== null ? tr("Up next in {left}", { left }) : tr("Up next")}</p>
          <p className="mt-0.5 line-clamp-2 font-semibold leading-snug">{next.title}</p>
          {next.channel && <p className="truncate text-xs text-white/60">{next.channel}</p>}
          <div className="mt-3 flex gap-2">
            <button onClick={() => { setShown(false); setLeft(null); }} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">
              <X className="h-4 w-4" />{tr("Cancel")}
            </button>
            <button onClick={() => router.push(next.href)} className="relative inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-full bg-white px-4 text-sm font-semibold text-black">
              <span className="absolute inset-y-0 left-0 bg-volt/60 transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
              <span className="relative inline-flex items-center gap-1.5"><Play className="h-4 w-4 fill-black" />{tr("Play now")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
