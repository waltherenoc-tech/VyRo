"use client";


import { tr } from "@/lib/i18n";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

// Pages visited inside VYRO during this visit, so "back" never leaves the app.
const trail: string[] = [];

/** Back arrow shown on every page except Home. */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (trail[trail.length - 2] === pathname) trail.pop(); // went back
    else if (trail[trail.length - 1] !== pathname) trail.push(pathname);
  }, [pathname]);

  if (pathname === "/") return null;
  return (
    <button
      onClick={() => (trail.length > 1 ? router.back() : router.push("/"))}
      aria-label={tr("Go back")}
      title={tr("Back")}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-paper hover:bg-graphite"
    >
      <ArrowLeft className="h-5 w-5" />
    </button>
  );
}
