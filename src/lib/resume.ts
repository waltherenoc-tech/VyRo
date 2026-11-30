/**
 * Remembers where each video was left off (on this device), so reopening it continues from there.
 * Stored in localStorage; keeps the most recent 300 videos.
 */
const KEY = "vyro.resume.v1";
const MAX = 300;
export const RESUME_CHANGED = "vyro:resume-changed";
const CHANGED = RESUME_CHANGED;

/** Title/picture kept for YouTube videos so "Continue watching" can show them. */
export type ResumeMeta = { title: string; thumbnail: string; channel: string };
type Entry = { t: number; d: number; at: number; m?: ResumeMeta };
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
    window.dispatchEvent(new Event(CHANGED));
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
  else {
    const prev = s[id];
    // Saving every few seconds shouldn't spam listeners: only notify when it moved 5s+.
    if (prev && Math.abs(prev.t - t) < 5 && prev.d) return;
    s[id] = { t: Math.floor(t), d: Number.isFinite(duration) ? Math.floor(duration) : 0, at: Date.now(), m: prev?.m };
  }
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

/** Remembers a YouTube video's title and picture so it can be listed in "Continue watching". */
export function setResumeMeta(id: string, m: ResumeMeta) {
  try {
    const s = read();
    const e = s[id];
    if (e && JSON.stringify(e.m) === JSON.stringify(m)) return;
    s[id] = e ? { ...e, m } : { t: 0, d: 0, at: Date.now(), m };
    write(s);
  } catch {}
}

export interface InProgress { id: string; t: number; d: number; at: number; m?: ResumeMeta }

/** Videos started but not finished, most recent first. */
export function listInProgress(limit = 20): InProgress[] {
  const s = read();
  return Object.entries(s)
    .filter(([, e]) => e.t >= 10 && !(e.d > 0 && e.t > e.d - 15))
    .map(([id, e]) => ({ id, ...e }))
    .sort((a, b) => b.at - a.at)
    .slice(0, limit);
}
