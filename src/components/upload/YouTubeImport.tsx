"use client";


import { tr } from "@/lib/i18n";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Link2, Loader2 } from "lucide-react";
import { CATEGORIES, type Category, type Visibility } from "@/lib/types";
import { useSession } from "@/lib/store/session";
import { authedFetch } from "@/lib/services/remote";
import { parseYouTubeId, youTubeEmbedUrl } from "@/lib/streaming/youtube";
import { cn } from "@/lib/format";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";

const field = "w-full rounded-xl border border-steel bg-charcoal px-3.5 text-[15px] placeholder:text-mist focus:border-volt/70 focus:outline-none";

interface Preview { id: string; title: string; author: string; isShort: boolean }

const ERRORS: Record<string, string> = {
  invalid_url: "That doesn't look like a YouTube link. Copy it from the Share button on YouTube.",
  not_embeddable: "This video is private, removed, or its owner doesn't allow it to be played on other sites.",
  already_added: "You already added this video to your channel.",
  unauthorized: "Your session expired. Sign in again.",
  not_configured: "Publishing isn't set up on the server yet (SUPABASE_SECRET_KEY is missing).",
};

export function YouTubeImport() {
  const { user, mode } = useSession();
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("Entertainment");
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [isShort, setIsShort] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  // Look the link up as soon as it's a valid YouTube URL.
  useEffect(() => {
    const id = parseYouTubeId(url);
    if (!id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear preview when the link is removed
      setPreview(null);
      return;
    }
    let alive = true;
    setChecking(true);
    setError("");
    fetch(`/api/videos/youtube?url=${encodeURIComponent(url)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!alive) return;
        if (!r.ok) {
          setPreview(null);
          setError(tr(ERRORS[d.error] ?? "Couldn't check that link. Try again."));
          return;
        }
        setPreview(d);
        setTitle(d.title.slice(0, 100));
        setIsShort(d.isShort);
      })
      .catch(() => alive && setError(tr("Couldn't check that link. Try again.")))
      .finally(() => alive && setChecking(false));
    return () => {
      alive = false;
    };
  }, [url]);

  async function publish() {
    if (!preview) return;
    setBusy(true);
    setError("");
    const res = await authedFetch("/api/videos/youtube", {
      method: "POST",
      body: JSON.stringify({ url, title, description, category, visibility, isShort }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(tr(ERRORS[d.error] ?? "Couldn't publish. Try again."));
    setDone(d.videoId);
    toast(tr("Published"));
  }

  if (mode !== "supabase")
    return <p className="rounded-2xl border border-steel bg-charcoal p-4 text-sm text-fog">{tr("Adding YouTube videos needs accounts connected (Supabase).")}</p>;
  if (!user)
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-steel bg-charcoal p-4 text-sm">
        <p className="flex-1 text-fog">{tr("Sign in to add videos to your channel.")}</p>
        <Link href="/sign-in?next=/upload" className="rounded-full bg-paper px-4 py-2 font-semibold text-ink">{tr("Sign in")}</Link>
      </div>
    );

  if (done)
    return (
      <div className="rounded-2xl border border-volt/40 bg-volt/[0.06] p-5">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5 text-volt" />{tr("Published on VYRO")}</p>
        <p className="mt-1 text-sm text-fog">{tr("It plays with YouTube's player. Views, likes and comments are counted on VYRO.")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/watch/${done}`} className="inline-flex h-10 items-center rounded-full bg-volt px-5 text-sm font-semibold text-volt-ink">{tr("Watch it")}</Link>
          <button onClick={() => { setDone(null); setUrl(""); setPreview(null); setDescription(""); }} className="inline-flex h-10 items-center rounded-full border border-steel px-5 text-sm font-semibold hover:bg-graphite">{tr("Add another")}</button>
        </div>
      </div>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <div>
          <label htmlFor="yt-url" className="mb-1.5 block text-sm font-medium">{tr("YouTube link")}</label>
          <div className="relative">
            <Link2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
            <input id="yt-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={tr("https://www.youtube.com/watch?v=… or youtu.be/…")} className={cn(field, "h-12 pl-10")} autoFocus />
            {checking && <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-mist" />}
          </div>
          <p className="mt-1.5 text-xs text-mist">{tr("On YouTube, tap Share → Copy link, then paste it here. Works with videos, Shorts and live replays.")}</p>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </div>

        {preview && (
          <>
            <div>
              <label htmlFor="yt-title" className="mb-1.5 flex justify-between text-sm font-medium">{tr("Title")}{" "}<span className="text-xs font-normal text-mist">{title.length}/100</span></label>
              <input id="yt-title" value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} className={cn(field, "h-11")} />
            </div>
            <div>
              <label htmlFor="yt-desc" className="mb-1.5 block text-sm font-medium">{tr("Description")}{" "}<span className="font-normal text-mist">{tr("(optional)")}</span></label>
              <textarea id="yt-desc" value={description} maxLength={4500} rows={4} onChange={(e) => setDescription(e.target.value)} className={cn(field, "resize-y py-3")} placeholder={tr("Add your own notes. Credit to the original channel is added automatically.")} />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="yt-cat" className="mb-1.5 block text-sm font-medium">{tr("Category")}</label>
                <select id="yt-cat" value={category} onChange={(e) => setCategory(e.target.value as Category)} className={cn(field, "h-11")}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{tr(c)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="yt-vis" className="mb-1.5 block text-sm font-medium">{tr("Visibility")}</label>
                <select id="yt-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)} className={cn(field, "h-11")}>
                  <option value="public">{tr("Public")}</option><option value="unlisted">{tr("Unlisted")}</option><option value="private">{tr("Private")}</option>
                </select>
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={isShort} onChange={(e) => setIsShort(e.target.checked)} className="accent-[var(--color-volt)]" />
              {tr("Show it in VYRO Shorts (vertical video)")}
            </label>
          </>
        )}
      </div>

      <aside className="space-y-4">
        <div className="overflow-hidden rounded-2xl border border-steel bg-charcoal">
          <div className="aspect-video bg-black">
            {preview ? (
              <iframe src={youTubeEmbedUrl(preview.id)} title={preview.title} allow="encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" />
            ) : (
              <div className="grid h-full place-items-center px-6 text-center text-sm text-mist">{tr("Paste a link to preview it here")}</div>
            )}
          </div>
          {preview && (
            <div className="p-4">
              <p className="line-clamp-2 font-semibold">{title || preview.title}</p>
              <p className="mt-1 text-xs text-fog">{tr("From YouTube:")}{" "}{preview.author}</p>
            </div>
          )}
        </div>
        <p className="text-xs leading-relaxed text-mist">{tr("Only add videos you own or that are allowed to be shared. The video stays on YouTube and plays with YouTube's player.")}</p>
        <Button variant="primary" className="w-full justify-center" disabled={!preview || busy || !title.trim()} onClick={publish}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}{tr("Publish on VYRO")}
        </Button>
      </aside>
    </div>
  );
}
