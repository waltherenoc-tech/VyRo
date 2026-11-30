"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { catalog } from "@/lib/services/catalog";
import { clearResume, formatClock, listInProgress, RESUME_CHANGED, type InProgress } from "@/lib/resume";
import { Rail, SectionHeader } from "./Rail";

interface Card { key: string; href: string; title: string; thumbnail: string; channel: string; t: number; d: number }

function toCard(e: InProgress): Card | null {
  if (e.id.startsWith("yt:")) {
    if (!e.m) return null;
    const vid = e.id.slice(3);
    return { key: e.id, href: `/yt/${vid}`, title: e.m.title, thumbnail: e.m.thumbnail || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, channel: e.m.channel, t: e.t, d: e.d };
  }
  const v = catalog.getVideo(e.id);
  if (!v) return null;
  return { key: e.id, href: `/watch/${v.id}`, title: v.title, thumbnail: v.thumbnailUrl, channel: catalog.getCreator(v.creatorId)?.name ?? "", t: e.t, d: e.d || v.durationSec };
}

/** Videos you started and didn't finish on this device, so you can pick up where you left off. */
export function ContinueWatching() {
  const [cards, setCards] = useState<Card[]>([]);

  useEffect(() => {
    const load = () => setCards(listInProgress(24).map(toCard).filter((c): c is Card => !!c).slice(0, 16));
    load();
    window.addEventListener(RESUME_CHANGED, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(RESUME_CHANGED, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  if (!cards.length) return null;
  return (
    <section>
      <SectionHeader title={tr("Continue watching")} note={tr("Pick up right where you left off")} />
      <Rail label={tr("Continue watching")}>
        {cards.map((c) => (
          <div key={c.key} role="listitem" className="group relative w-[260px] shrink-0 snap-start sm:w-[300px]">
            <Link href={c.href} className="block">
              <div className="relative aspect-video overflow-hidden rounded-xl bg-graphite">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                  {formatClock(c.t)}{c.d ? ` / ${formatClock(c.d)}` : ""}
                </span>
                {c.d > 0 && (
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                    <span className="block h-full bg-volt" style={{ width: `${Math.min(100, (c.t / c.d) * 100)}%` }} />
                  </span>
                )}
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{c.title}</p>
              {c.channel && <p className="mt-0.5 truncate text-xs text-fog">{c.channel}</p>}
            </Link>
            <button
              onClick={() => clearResume(c.key)}
              aria-label={tr("Remove {title} from Continue watching", { title: c.title })}
              className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white opacity-100 transition-opacity hover:bg-black sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </Rail>
    </section>
  );
}
