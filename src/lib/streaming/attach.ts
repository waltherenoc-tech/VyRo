"use client";

import type { PlaybackSource } from "./playback";

/**
 * Native HLS only on Apple's Safari (needed for AirPlay). Recent Chrome versions report
 * "maybe" for HLS but fail on some streams, so everything else uses hls.js (MSE).
 */
export function shouldUseNativeHls(el: HTMLMediaElement): boolean {
  if (typeof navigator === "undefined" || !el.canPlayType("application/vnd.apple.mpegurl")) return false;
  const ua = navigator.userAgent;
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android|Electron|Claude/i.test(ua);
  const hasMse = typeof window !== "undefined" && ("MediaSource" in window || "ManagedMediaSource" in window);
  return isSafari || !hasMse;
}

/**
 * Attaches a playback source to a <video>. HLS uses native playback where the browser
 * supports it (Safari, iOS) and hls.js elsewhere. Returns a cleanup function.
 */
export function attachSource(el: HTMLVideoElement, source: PlaybackSource, onError?: () => void): () => void {
  if (source.kind === "youtube" || !source.url) return () => {};
  let destroyed = false;
  let hls: { destroy(): void } | null = null;
  if (source.kind === "hls" && !shouldUseNativeHls(el)) {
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
