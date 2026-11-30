import type { Metadata } from "next";
import { YouTubeChannelView } from "@/components/youtube/YouTubeChannelView";

export const metadata: Metadata = { title: "Channel" };

export default async function Page({ params }: PageProps<"/ytc/[id]">) {
  const { id } = await params;
  return <YouTubeChannelView id={id} />;
}
