"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Tv, X } from "lucide-react";
import { isAppleWebKit } from "@/lib/streaming/attach";

/**
 * YouTube's embedded player sends only sound over AirPlay, and VYRO can't reach the
 * video stream itself. This explains the two ways that do show the picture on a TV.
 */
export function WatchOnTv({ videoId }: { videoId: string }) {
  const [open, setOpen] = useState(false);
  const [apple, setApple] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device detection after mount
    setApple(isAppleWebKit());
  }, []);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel"
      >
        <Tv className="h-[18px] w-[18px]" />Watch on TV
      </button>
      {open && (
        <div role="dialog" aria-modal aria-label="Watch on TV" className="fixed inset-0 z-[70] grid place-items-end bg-black/60 sm:place-items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-t-3xl bg-charcoal p-6 pb-[calc(env(safe-area-inset-bottom)+24px)] sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-xl font-bold">Watch this on your TV</h2>
              <button onClick={() => setOpen(false)} aria-label="Close" className="-mr-2 -mt-1 grid h-9 w-9 place-items-center rounded-full hover:bg-graphite"><X className="h-5 w-5" /></button>
            </div>
            <p className="mt-2 text-sm text-fog">
              YouTube videos play in YouTube&apos;s own player, which sends only the sound over {apple ? "AirPlay" : "the TV connection"}. Two ways to get the picture too:
            </p>
            <ol className="mt-5 space-y-4 text-sm">
              <li>
                <p className="font-semibold">Open it in the YouTube app</p>
                <p className="mt-0.5 text-fog">Then tap {apple ? "AirPlay" : "Cast"} in YouTube&apos;s player and pick your TV.</p>
                <a
                  href={`https://www.youtube.com/watch?v=${videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-volt px-4 font-semibold text-volt-ink"
                >
                  <ExternalLink className="h-4 w-4" />Open in YouTube
                </a>
              </li>
              <li>
                <p className="font-semibold">{apple ? "Mirror your screen" : "Cast your screen"}</p>
                <p className="mt-0.5 text-fog">
                  {apple
                    ? "Open Control Center, tap Screen Mirroring and pick your TV. Then play the video here in full screen."
                    : "Pull down quick settings, tap Cast (or Smart View) and pick your TV. Then play the video here in full screen."}
                </p>
              </li>
            </ol>
            <p className="mt-5 text-xs text-mist">Videos uploaded to VYRO go to the TV directly from the {apple ? "AirPlay" : "Cast"} button in the player.</p>
          </div>
        </div>
      )}
    </>
  );
}
