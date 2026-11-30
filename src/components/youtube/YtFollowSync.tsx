"use client";

import { useEffect, useRef } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/store/session";
import { useYtSaved, ytSaved } from "@/lib/yt-saved";

/**
 * Keeps followed YouTube channels on the account (auth user metadata), so they show up on
 * every device the person signs in on. Renders nothing.
 */
export function YtFollowSync() {
  const { user, mode } = useSession();
  const { follows } = useYtSaved();
  const pulled = useRef<string | null>(null);
  const last = useRef("");
  const sb = mode === "supabase" ? getSupabase() : null;
  const uid = user?.id ?? null;

  useEffect(() => {
    if (!sb || !uid || pulled.current === uid) return;
    pulled.current = uid;
    sb.auth.getUser().then(({ data }) => {
      const ids = data.user?.user_metadata?.yt_follows;
      const list = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
      last.current = JSON.stringify(list);
      ytSaved.mergeFollows(list);
    }).catch(() => {});
  }, [sb, uid]);

  useEffect(() => {
    if (!sb || !uid || pulled.current !== uid) return;
    const ids = follows.map((f) => f.id).slice(0, 100);
    const json = JSON.stringify(ids);
    if (json === last.current) return;
    const t = setTimeout(() => {
      last.current = json;
      sb.auth.updateUser({ data: { yt_follows: ids } }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [sb, uid, follows]);

  useEffect(() => { if (!uid) pulled.current = null; }, [uid]);
  return null;
}
