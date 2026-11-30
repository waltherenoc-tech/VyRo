"use client";

import { useState } from "react";
import { tr } from "@/lib/i18n";
import { cn } from "@/lib/format";
import { Comments } from "../watch/Comments";
import { YouTubeComments } from "./YouTubeComments";

/** Comments on a YouTube video: VYRO's own conversation (write and reply here) and YouTube's comments. */
export function YtCommentsPanel({ videoId }: { videoId: string }) {
  const [tab, setTab] = useState<"vyro" | "youtube">("vyro");
  return (
    <div>
      <div role="tablist" aria-label={tr("Comments")} className="mb-2 flex gap-2">
        {([["vyro", tr("On VYRO")], ["youtube", tr("On YouTube")]] as const).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn("h-8 rounded-lg px-3 text-sm font-semibold transition-colors", tab === k ? "bg-paper text-ink" : "bg-graphite text-paper hover:bg-steel")}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "vyro" ? <Comments initial={[]} total={0} videoId={`yt:${videoId}`} youtubeId={videoId} /> : <YouTubeComments videoId={videoId} />}
    </div>
  );
}
