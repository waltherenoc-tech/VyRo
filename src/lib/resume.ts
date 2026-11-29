/**
 * Remembers where each video was left off (on this device), so reopening it continues from there.
 * Stored in localStorage; keeps the most recent 300 videos.
 */
const KEY = "vyro.resume.v1";
const MAX = 300;

type Entry = { t: number; d: number; at: number };
type Store = Record<string, Entry>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Store;
  } catch {
    return {};
  }
}

function write(s: Store) {
  try {
    const ids = Object.keys(s);
    if (ids.length > MAX) {
      ids.sort((a, b) => s[a].at - s[b].at).slice(0, ids.length - MAX).forEach((id) => delete s[id]);
    }
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

/** Seconds to resume from, or 0 when the video should start from the beginning. */
export function getResume(id: string): number {
  const e = read()[id];
  if (!e) return 0;
  // Skip the first few seconds and the very end (credits / finished videos start over).
  if (e.t < 10) return 0;
  if (e.d > 0 && e.t > e.d - 15) return 0;
  return Math.floor(e.t);
}

export function saveResume(id: string, t: number, duration: number) {
  if (!id || !Number.isFinite(t)) return;
  const s = read();
  if (duration > 0 && t > duration - 15) delete s[id];
  else s[id] = { t: Math.floor(t), d: Number.isFinite(duration) ? Math.floor(duration) : 0, at: Date.now() };
  write(s);
}

export function clearResume(id: string) {
  const s = read();
  delete s[id];
  write(s);
}

export function formatClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
