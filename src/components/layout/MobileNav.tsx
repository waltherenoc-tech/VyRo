"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Library, Plus, Users, Zap } from "lucide-react";
import { cn } from "@/lib/format";
import { isActive } from "./nav-items";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/shorts", label: "Shorts", icon: Zap },
  { href: "/upload", label: "Create", icon: Plus, primary: true },
  { href: "/subscriptions", label: "Subs", icon: Users },
  { href: "/library", label: "Library", icon: Library },
];

export function MobileNav() {
  const pathname = usePathname();
  const onShorts = pathname.startsWith("/shorts");
  return (
    <nav aria-label={tr("Primary")} className={cn("fixed inset-x-0 bottom-0 z-40 flex h-[calc(var(--mobile-nav-h)+env(safe-area-inset-bottom))] items-stretch border-t pb-[env(safe-area-inset-bottom)] md:hidden", onShorts ? "border-white/10 bg-black" : "border-steel bg-ink/95 backdrop-blur-xl")}>
      {items.map(({ href, label, icon: Icon, primary }) => {
        const active = isActive(pathname, href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px]">
            {primary ? (
              <span className="grid h-8 w-11 place-items-center rounded-xl bg-volt text-volt-ink"><Icon className="h-5 w-5" strokeWidth={2.6} /></span>
            ) : (
              <Icon className={cn("h-[22px] w-[22px]", active ? "text-volt" : "text-paper")} strokeWidth={active ? 2.4 : 1.8} />
            )}
            <span className={cn(active ? "font-semibold text-paper" : "text-fog", primary && "sr-only")}>{tr(label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
