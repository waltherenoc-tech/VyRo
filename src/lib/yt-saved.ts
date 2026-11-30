"use client";

import { useSyncExternalStore } from "react";

/** Likes, dislikes and Watch Later for YouTube videos, kept on this device. */
export interface YtMeta { id: string; title: string; channel: string; thumbnail: string; durationSec: number }
interface State { liked: YtMeta[]; disliked: string[]; later: YtMeta[] }

const KEY = "vyro.yt-saved.v1";
const EMPTY: State = { liked: [], disliked: [], later: [] };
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
