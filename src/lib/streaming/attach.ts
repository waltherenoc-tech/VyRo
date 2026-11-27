"use client";

import type { PlaybackSource } from "./playback";

/**
 * Attaches a playback source to a <video>. HLS uses native playback where the browser
 * supports it (Safari, iOS) and hls.js elsewhere. Returns a cleanup function.
 */
export function attachSource(el: HTMLVideoElement, source: PlaybackSource, onError?: () => void): () => void {
  if (source.kind === "youtube" || !source.url) return () => {};
  let destroyed = false;
  let hls: { destroy(): void } | null = null;
  if (source.kind === "hls" && !el.canPlayType("application/vnd.apple.mpegurl")) {
    import("hls.js").then(({ default: Hls }) => {
      if (destroyed) return;
      if (!Hls.isSupported()) return onError?.();
      const h = new Hls({ capLevelToPlayerSize: true });
      h.on(Hls.Events.ERROR, (_e, data) => data.fatal && onError?.());
      h.loadSource(source.url);
      h.attachMedia(el);
      hls = h;
    });
  } else {
    el.src = source.url;
  }
  return () => {
    destroyed = true;
    hls?.destroy();
    el.removeAttribute("src");
    el.load();
  };
}
