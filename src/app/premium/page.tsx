import type { Metadata } from "next";
import { Suspense } from "react";
import { PremiumView } from "@/components/premium/PremiumView";

export const metadata: Metadata = {
  title: "VYRO Premium",
  description: "Download videos to watch offline, upload without limits and get the Premium badge. $7.99 a month or $79.99 a year, cancel anytime.",
};

export default function Page() {
  return (
    <Suspense>
      <PremiumView />
    </Suspense>
  );
}
