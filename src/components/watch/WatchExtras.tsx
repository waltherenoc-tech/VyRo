"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { MessageSquare, SkipForward } from "lucide-react";
import { formatCount } from "@/lib/format";

const pill = "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel";

/** Opens the comments (and scrolls to them). */
export function CommentsButton({ count }: { count?: number }) {
  return (
    <button className={pill} onClick={() => window.dispatchEvent(new Event("vyro:open-comments"))}>
      <MessageSquare className="h-[18px] w-[18px]" />{count ? formatCount(count) : tr("Comments")}
    </button>
  );
}

/** Jump to the next video. */
export function NextButton({ href }: { href?: string }) {
  if (!href) return null;
  return (
    <Link href={href} className={pill} aria-label={tr("Next video")}>
      <SkipForward className="h-[18px] w-[18px]" />{tr("Next")}
    </Link>
  );
}
