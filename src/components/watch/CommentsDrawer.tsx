"use client";


import { tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, MessageSquare } from "lucide-react";
import { cn, formatCount } from "@/lib/format";

/**
 * On phones and tablets, comments sit right under the description as a tappable card
 * (like YouTube) so they're easy to reach while the video keeps playing at the top.
 * On wide screens they're always open.
 */
export function CommentsDrawer({ count, preview, children }: { count?: number; preview?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = () => {
      setOpen(true);
      setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    };
    window.addEventListener("vyro:open-comments", f);
    return () => window.removeEventListener("vyro:open-comments", f);
  }, []);
  return (
    <div ref={box} className="scroll-mt-[calc(var(--header-h)+56vw+8px)] lg:scroll-mt-[calc(var(--header-h)+8px)]">
      {!open && (
        <button onClick={() => setOpen(true)} className="mt-4 w-full rounded-xl bg-charcoal p-3.5 text-left xl:hidden" aria-expanded={false}>
          <span className="flex items-center gap-2 text-sm font-semibold">
            <MessageSquare className="h-4 w-4" />{tr("Comments")}
            {count !== undefined && count > 0 && <span className="font-normal text-fog">{formatCount(count)}</span>}
            <ChevronDown className="ml-auto h-4 w-4 text-fog" />
          </span>
          <span className="mt-1.5 line-clamp-2 block text-[13px] text-fog">{preview || tr("Tap to read and join the conversation.")}</span>
        </button>
      )}
      <div className={cn(!open && "max-xl:hidden")}>
        {open && (
          <button onClick={() => setOpen(false)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-fog hover:text-paper xl:hidden">
            <ChevronDown className="h-4 w-4 rotate-180" />{tr("Hide comments")}
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
