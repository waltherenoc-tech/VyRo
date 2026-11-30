"use client";


import { tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { ArrowUpToLine, X } from "lucide-react";
import { cn } from "@/lib/format";
import { PAUSE_EVENT } from "./Player";
import { UpNextOverlay, type NextVideo } from "./UpNextOverlay";

/**
 * Keeps the video playing while you scroll, like YouTube:
 * - Phones and tablets: the player stays pinned under the top bar while comments and
 *   recommendations scroll beneath it.
 * - Computers: once the player scrolls out of view it shrinks into a floating mini player
 *   in the corner. The same player element moves, so playback never restarts.
 */
export function StickyPlayer({ children, next }: { children: React.ReactNode; next?: NextVideo | null }) {
  const holder = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const io = new IntersectionObserver(
      ([e]) => {
        const out = !e.isIntersecting && e.boundingClientRect.top < 0;
        setFloating(wide.matches && out);
        if (!out) setDismissed(false);
      },
      { threshold: 0, rootMargin: "-60px 0px 0px 0px" },
    );
    io.observe(el);
    const onResize = () => { if (!wide.matches) setFloating(false); };
    wide.addEventListener("change", onResize);
    return () => { io.disconnect(); wide.removeEventListener("change", onResize); };
  }, []);

  const mini = floating && !dismissed;

  return (
    <div ref={holder} className="relative z-30 aspect-video w-full bg-black max-lg:sticky max-lg:top-[var(--header-h)] sm:rounded-[16px]">
      <div
        className={cn(
          mini
            ? "fixed bottom-5 right-5 z-50 w-[400px] overflow-hidden rounded-xl shadow-[0_18px_50px_-12px_rgba(0,0,0,.7)] ring-1 ring-white/10"
            : "absolute inset-0",
        )}
      >
        {children}
        <UpNextOverlay key={next?.href ?? "none"} next={next} />
        {mini && (
          <div className="absolute right-2 top-2 z-30 flex gap-1.5">
            <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label={tr("Back to the video")} title={tr("Back to the video")} className="grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white hover:bg-black">
              <ArrowUpToLine className="h-4 w-4" />
            </button>
            <button onClick={() => { window.dispatchEvent(new Event(PAUSE_EVENT)); setDismissed(true); }} aria-label={tr("Close mini player")} title={tr("Close")} className="grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white hover:bg-black">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
