"use client";


import { tr } from "@/lib/i18n";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { AskPanel, type AskTarget } from "./AskPanel";

/** "✦ Ask" pill that opens the Gemini panel for this video. */
export function AskButton({ target }: { target: AskTarget }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel">
        <Sparkles className="h-[18px] w-[18px] text-[#9b72cb]" />{tr("Ask")}
      </button>
      <AskPanel key={`${target.kind}:${target.id}`} open={open} onClose={() => setOpen(false)} target={target} />
    </>
  );
}
