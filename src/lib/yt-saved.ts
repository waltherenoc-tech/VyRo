"use client";

import { useSyncExternalStore } from "react";

/** Likes, dislikes and Watch Later for YouTube videos, kept on this device. */
export interface YtMeta { id: string; title: string; channel: string; thumbnail: string; durationSec: number }
/** A YouTube channel you follow from VYRO. */
export interface YtChannelRef { id: string; title: string; avatar: string }
interface State { liked: YtMeta[]; disliked: string[]; later: YtMeta[]; follows: YtChannelRef[] }

const KEY = "vyro.yt-saved.v1";
const EMPTY: State = { liked: [], disliked: [], later: [], follows: [] };
let state: State = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { state = { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY) || "{}") as Partial<State>) }; } catch {}
}
function set(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  subs.forEach((f) => f());
}

export const ytSaved = {
  toggleLike(m: YtMeta) {
    load();
    const on = !state.liked.some((x) => x.id === m.id);
    set({ ...state, liked: on ? [m, ...state.liked] : state.liked.filter((x) => x.id !== m.id), disliked: state.disliked.filter((x) => x !== m.id) });
    return on;
  },
  toggleDislike(id: string) {
    load();
    const on = !state.disliked.includes(id);
    set({ ...state, disliked: on ? [id, ...state.disliked] : state.disliked.filter((x) => x !== id), liked: state.liked.filter((x) => x.id !== id) });
    return on;
  },
  toggleLater(m: YtMeta) {
    load();
    const on = !state.later.some((x) => x.id === m.id);
    set({ ...state, later: on ? [m, ...state.later] : state.later.filter((x) => x.id !== m.id) });
    return on;
  },
  toggleFollow(c: YtChannelRef) {
    load();
    const on = !state.follows.some((x) => x.id === c.id);
    set({ ...state, follows: on ? [c, ...state.follows] : state.follows.filter((x) => x.id !== c.id) });
    return on;
  },
  /** Adds channels followed on another device (ids from the account). */
  mergeFollows(ids: string[]) {
    load();
    const known = new Set(state.follows.map((x) => x.id));
    const extra = ids.filter((id) => !known.has(id)).map((id) => ({ id, title: "", avatar: "" }));
    if (extra.length) set({ ...state, follows: [...state.follows, ...extra] });
  },
  /** Fills in names and pictures fetched from YouTube. */
  updateChannels(info: { id: string; title: string; avatar: string }[]) {
    load();
    let changed = false;
    const follows = state.follows.map((f) => {
      const i = info.find((x) => x.id === f.id);
      if (i && (i.title !== f.title || i.avatar !== f.avatar)) { changed = true; return { id: f.id, title: i.title, avatar: i.avatar }; }
      return f;
    });
    if (changed) set({ ...state, follows });
  },
  followIds() {
    load();
    return state.follows.map((f) => f.id);
  },
  remove(list: "liked" | "later", id: string) {
    load();
    set({ ...state, [list]: state[list].filter((x) => x.id !== id) });
  },
};

export function useYtSaved(): State {
  return useSyncExternalStore(
    (f) => { load(); subs.add(f); return () => subs.delete(f); },
    () => { load(); return state; },
    () => EMPTY,
  );
}
