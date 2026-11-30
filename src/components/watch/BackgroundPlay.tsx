"use client";


import { tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Headphones, Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import type { PlaybackSource } from "@/lib/streaming/playback";
import { attachSource } from "@/lib/streaming/attach";
import { formatDuration } from "@/lib/format";
import { saveResume } from "@/lib/resume";

/**
 * Background play: the video's sound keeps going while you use other apps or lock the phone,
 * with controls on the lock screen (Media Session). Uses an <audio> element, which phones
 * let keep playing in the background (a <video> gets paused).
 */
export function BackgroundPlay({ source, title, artist, poster, startAt, resumeId, onExit }: {
  source: PlaybackSource; title: string; artist?: string; poster: string; startAt: number; resumeId?: string; onExit: (at: number) => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(startAt);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const detach = attachSource(el, source);
    const onMeta = () => {
      el.currentTime = startAt;
      el.play().catch(() => {});
    };
    el.addEventListener("loadedmetadata", onMeta, { once: true });
    const ms = "mediaSession" in navigator ? navigator.mediaSession : null;
    if (ms) {
      ms.metadata = new MediaMetadata({ title, artist: artist ?? "VYRO", artwork: poster ? [{ src: poster, sizes: "512x512" }] : [] });
      ms.setActionHandler("play", () => el.play());
      ms.setActionHandler("pause", () => el.pause());
      ms.setActionHandler("seekbackward", () => { el.currentTime = Math.max(0, el.currentTime - 10); });
      ms.setActionHandler("seekforward", () => { el.currentTime = el.currentTime + 10; });
      try { ms.setActionHandler("seekto", (d) => { if (d.seekTime != null) el.currentTime = d.seekTime; }); } catch {}
    }
    const save = () => { if (resumeId && el.currentTime > 0) saveResume(resumeId, el.currentTime, el.duration || 0); };
    const timer = setInterval(() => { if (!el.paused) save(); }, 5000);
    el.addEventListener("pause", save);
    return () => {
      save();
      clearInterval(timer);
      el.removeEventListener("pause", save);
      detach();
      if (ms) for (const a of ["play", "pause", "seekbackward", "seekforward", "seekto"] as MediaSessionAction[]) { try { ms.setActionHandler(a, null); } catch {} }
    };
  }, [source, title, artist, poster, startAt, resumeId]);

  const el = () => audio.current;
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black p-3 text-white sm:gap-4 sm:p-4">
      <audio
        ref={audio}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
      />
      <button onClick={() => onExit(el()?.currentTime ?? time)} aria-label={tr("Back to video")} title={tr("Back to video")} className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full hover:bg-white/10"><X className="h-5 w-5" /></button>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {poster ? <img src={poster} alt="" className="hidden h-20 w-20 rounded-xl object-cover sm:block" /> : null}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-volt"><Headphones className="h-3.5 w-3.5" />{tr("Background play")}</p>
          <p className="line-clamp-2 max-w-[42ch] font-semibold">{title}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <button onClick={() => { const a = el(); if (a) a.currentTime = Math.max(0, a.currentTime - 10); }} aria-label={tr("Back 10 seconds")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"><RotateCcw className="h-5 w-5" /></button>
        <button onClick={() => { const a = el(); if (!a) return; if (a.paused) a.play(); else a.pause(); }} aria-label={playing ? tr("Pause") : tr("Play")} className="grid h-14 w-14 place-items-center rounded-full bg-white text-black">
          {playing ? <Pause className="h-6 w-6 fill-black" /> : <Play className="ml-0.5 h-6 w-6 fill-black" />}
        </button>
        <button onClick={() => { const a = el(); if (a) a.currentTime = a.currentTime + 10; }} aria-label={tr("Forward 10 seconds")} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"><RotateCw className="h-5 w-5" /></button>
      </div>
      {Number.isFinite(duration) && duration > 0 && (
        <div className="flex w-full max-w-md items-center gap-3 text-xs tabular-nums text-white/70">
          <span>{formatDuration(time)}</span>
          <div className="relative h-5 flex-1">
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/20">
              <div className="h-full rounded-full bg-volt" style={{ width: `${(Math.min(time, duration) / duration) * 100}%` }} />
            </div>
            <input type="range" min={0} max={duration} step={1} value={Math.min(time, duration)} onChange={(e) => { const a = el(); if (a) a.currentTime = Number(e.target.value); }} aria-label={tr("Seek")} className="range absolute inset-0 w-full opacity-0" />
          </div>
          <span>{formatDuration(duration)}</span>
        </div>
      )}
      <p className="hidden text-center text-xs text-white/50 sm:block">{tr("Keeps playing when you switch apps or lock your phone.")}</p>
    </div>
  );
}
