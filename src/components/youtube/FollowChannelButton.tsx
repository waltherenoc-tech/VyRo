"use client";

import { tr } from "@/lib/i18n";

import { Check, Plus } from "lucide-react";
import { cn } from "@/lib/format";
import { useYtSaved, ytSaved, type YtChannelRef } from "@/lib/yt-saved";
import { useToast } from "../ui/Toast";

/** Follow a YouTube channel inside VYRO: its new videos show up in Subscriptions. */
export function FollowChannelButton({ channel, className }: { channel: YtChannelRef; className?: string }) {
  const { follows } = useYtSaved();
  const toast = useToast();
  const on = follows.some((f) => f.id === channel.id);
  if (!/^UC[\w-]{22}$/.test(channel.id)) return null;
  return (
    <button
      onClick={() => toast(ytSaved.toggleFollow(channel) ? tr("Following {title}", { title: channel.title }) : tr("Unfollowed {title}", { title: channel.title }))}
      aria-pressed={on}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors",
        on ? "bg-graphite text-paper hover:bg-steel" : "bg-paper text-ink hover:opacity-90",
        className,
      )}
    >
      {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      {on ? tr("Following") : tr("Follow")}
    </button>
  );
}
