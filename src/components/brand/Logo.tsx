import { tr } from "@/lib/i18n";
import Link from "next/link";
import { cn } from "@/lib/format";

/** VYRO mark: a lime V cradling a play glyph. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d="M1 4h8.6L16 19.2 22.4 4H31L20.2 28h-8.4L1 4Z" fill="var(--color-volt)" />
      <path d="M13.3 5.2v6.6l5.6-3.3-5.6-3.3Z" fill="var(--color-paper)" />
    </svg>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label={tr("VYRO home")} className={cn("flex items-center gap-2 rounded-md", className)}>
      <LogoMark className="h-7 w-7" />
      {!compact && (
        <span className="font-display text-[22px] font-extrabold leading-none tracking-[-0.04em] text-paper">
          {tr("VYRO")}
        </span>
      )}
    </Link>
  );
}
