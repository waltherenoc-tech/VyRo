import type { Metadata } from "next";
import { YouTubeWatch } from "@/components/youtube/YouTubeWatch";

export const metadata: Metadata = { title: "Watch" };

export default async function YouTubeWatchPage({ params }: PageProps<"/yt/[id]">) {
  const { id } = await params;
  return <YouTubeWatch key={id} id={id} />;
}
