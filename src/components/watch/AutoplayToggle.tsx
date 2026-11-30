"use client";


import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { cn } from "@/lib/format";
import { getAutoplayNext, setAutoplayNext } from "@/lib/player-events";

/** "Autoplay" switch: play the next video automatically when this one ends. */
export function AutoplayToggle({ className }: { className?: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read this device's saved preference
    setOn(getAutoplayNext());
    const f = () => setOn(getAutoplayNext());
    window.addEventListener("vyro:autoplay-changed", f);
    return () => window.removeEventListener("vyro:autoplay-changed", f);
  }, []);
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => setAutoplayNext(!on)}
      title={on ? tr("Autoplay is on") : tr("Autoplay is off")}
      className={cn("inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-graphite px-3.5 text-sm font-semibold hover:bg-steel", className)}
    >
      <span className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-volt" : "bg-steel")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left]", on ? "left-[18px]" : "left-0.5")} />
      </span>
      {tr("Autoplay")}
    </button>
  );
}
