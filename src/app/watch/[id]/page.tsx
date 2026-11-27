import type { Metadata } from "next";
import { WatchView } from "@/components/watch/WatchView";
import { RemoteWatch } from "@/components/remote/RemoteWatch";
import { catalog } from "@/lib/services/catalog";
import { videos } from "@/lib/data/demo-catalog";

export function generateStaticParams() {
  return videos.map((v) => ({ id: v.id }));
}

export async function generateMetadata({ params }: PageProps<"/watch/[id]">): Promise<Metadata> {
  const { id } = await params;
  const v = catalog.getVideo(id);
  if (!v) return { title: "Watch" };
  return {
    title: v.title,
    description: v.description.split("\n")[0],
    openGraph: { title: v.title, images: [v.thumbnailUrl], type: "video.other" },
  };
}

export default async function WatchPage({ params }: PageProps<"/watch/[id]">) {
  const { id } = await params;
  const demo = catalog.getVideo(id);
  // Demo videos render immediately; real videos are loaded from Supabase in the browser.
  return demo ? <WatchView key={demo.id} video={demo} /> : <RemoteWatch id={id} />;
}
