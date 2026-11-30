"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownToLine, Check, Infinity as InfinityIcon, Play, Zap } from "lucide-react";
import { tr } from "@/lib/i18n";
import { useMembership } from "@/lib/billing/useMembership";
import { LogoMark } from "../brand/Logo";
import { Skeleton } from "../ui/Skeleton";

const PERKS = [
  { icon: Play, text: "Every video uploaded to VYRO" },
  { icon: Zap, text: "VYRO Shorts and creator channels" },
  { icon: ArrowDownToLine, text: "Download videos to watch offline" },
  { icon: InfinityIcon, text: "Upload and publish as much as you want" },
];

/** The membership offer shown in place of VYRO-only content. */
export function MembersWall({ compact = false }: { compact?: boolean }) {
  const { signedIn } = useMembership();
  const join = signedIn ? "/premium" : "/sign-in?mode=sign-up&next=/premium";
  return (
    <section className={compact ? "rounded-3xl border border-steel bg-charcoal px-5 py-7 sm:px-8" : "mx-auto flex min-h-[calc(100dvh-var(--header-h)-var(--mobile-nav-h))] max-w-xl flex-col justify-center px-5 py-10"}>
      <LogoMark className="h-10 w-10" />
      <h1 className="mt-5 font-display text-[30px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-4xl">{tr("Become a VYRO member")}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-fog">{tr("VYRO's videos, Shorts and channels are for members. YouTube is free for everyone, right here in VYRO.")}</p>
      <p className="mt-5 flex items-baseline gap-1.5">
        <span className="font-display text-4xl font-extrabold">$7.99</span>
        <span className="text-fog">/ {tr("month")}</span>
      </p>
      <ul className="mt-5 space-y-3">
        {PERKS.map(({ icon: I, text }) => (
          <li key={text} className="flex items-center gap-3 text-[15px]">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-volt/15 text-volt"><I className="h-4 w-4" /></span>
            {tr(text)}
          </li>
        ))}
      </ul>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link href={join} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-volt px-7 text-[15px] font-bold text-volt-ink hover:opacity-90">
          <Check className="h-5 w-5" />{tr("Join for $7.99 a month")}
        </Link>
        {!compact && (
          <Link href="/" className="inline-flex h-12 items-center justify-center rounded-full bg-graphite px-6 text-[15px] font-semibold hover:bg-steel">{tr("Watch YouTube for free")}</Link>
        )}
      </div>
      <p className="mt-4 text-[13px] text-mist">
        {signedIn ? tr("Cancel anytime.") : <>{tr("Already a member?")} <Link href="/sign-in?next=/" className="font-semibold text-paper underline-offset-2 hover:underline">{tr("Sign in")}</Link></>}
      </p>
    </section>
  );
}

/** Shows its children only to members; everyone else sees the membership offer. */
export function MembersGate({ children }: { children: ReactNode }) {
  const { checking, locked } = useMembership();
  if (checking) return <div className="mx-auto max-w-3xl space-y-4 px-4 py-8"><Skeleton className="aspect-video w-full rounded-2xl" /><Skeleton className="h-6 w-2/3" /></div>;
  if (locked) return <MembersWall />;
  return <>{children}</>;
}
