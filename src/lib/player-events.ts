/**
 * Small event bus between the video player and the rest of the watch page
 * (the Up next overlay, Gemini's clickable timestamps, the mini player).
 */
export const PLAYER_EVENTS = {
  pause: "vyro:pause-player",
  seek: "vyro:seek-player",
  ended: "vyro:player-ended",
} as const;

export function seekPlayer(seconds: number) {
  window.dispatchEvent(new CustomEvent(PLAYER_EVENTS.seek, { detail: { t: seconds } }));
}

export function onSeekRequest(handler: (t: number) => void) {
  const fn = (e: Event) => handler((e as CustomEvent<{ t: number }>).detail.t);
  window.addEventListener(PLAYER_EVENTS.seek, fn);
  return () => window.removeEventListener(PLAYER_EVENTS.seek, fn);
}

export function announceEnded() {
  window.dispatchEvent(new Event(PLAYER_EVENTS.ended));
}

/** "Autoplay next video" preference, remembered on this device (on by default). */
const AUTOPLAY_KEY = "vyro.autoplay";
export function getAutoplayNext(): boolean {
  try { return localStorage.getItem(AUTOPLAY_KEY) !== "0"; } catch { return true; }
}
export function setAutoplayNext(on: boolean) {
  try { localStorage.setItem(AUTOPLAY_KEY, on ? "1" : "0"); } catch {}
  window.dispatchEvent(new Event("vyro:autoplay-changed"));
}
