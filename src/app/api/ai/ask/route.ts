import { NextResponse } from "next/server";
import { GeminiError, generate, isGeminiConfigured, type GeminiContent } from "@/lib/server/gemini.server";
import { getAdmin } from "@/lib/supabase/admin.server";
import { isYouTubeConfigured, videoDetails } from "@/lib/server/youtube.server";

export const maxDuration = 300;


/**
 * POST { kind: "youtube" | "vyro", id, question, history?, notes?, lang? }
 * Gemini first watches the video once and writes timestamped notes (cached here and on the
 * viewer's device); questions are then answered from those notes, which is fast and cheap.
 */
type Body = { kind?: string; id?: string; question?: string; history?: { role?: string; text?: string }[]; notes?: string | null; lang?: string };

const notesCache = new Map<string, { notes: string; at: number }>();
const hits = new Map<string, number[]>();

function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return false;
}

const NOTES_PROMPT = `Watch this whole video and write detailed notes that will be used to answer viewers' questions later.
Write in the video's own language. Use this format:
SUMMARY: 4-6 sentences.
SPEAKERS: who appears or speaks, if identifiable.
TIMELINE: one line per moment, "[mm:ss] what happens or is said" (use [h:mm:ss] past one hour). Cover the whole video, roughly every 30-90 seconds, including names, numbers, claims and conclusions.
Do not invent anything you can't see or hear.`;

const SYSTEM = (lang: string) => `You are Gemini inside VYRO, a video app. You help viewers with the video they are watching.
Answer only from the video notes and details provided. If the notes don't cover something, say so briefly.
Reply in the viewer's language (their device language is "${lang}"; if they write in another language, use theirs).
Be concise: short paragraphs or "- " bullet points. When you mention a moment, include its time as [mm:ss] (or [h:mm:ss]) so the viewer can tap it. Use square brackets only for times: never write note labels such as [SUMMARY] or [TIMELINE].
Never claim to be human. Don't give medical, legal or financial advice beyond what the video says.`;

type Info = { key: string; youtubeId: string | null; title: string; description: string; durationSec: number; isLive: boolean };

async function youtubeMeta(id: string) {
  if (!isYouTubeConfigured()) return { title: "", description: "", durationSec: 0, isLive: false };
  try {
    const [v] = await videoDetails([id]);
    return { title: v?.title ?? "", description: (v?.description ?? "").slice(0, 3000), durationSec: v?.durationSec ?? 0, isLive: Boolean(v?.isLive) };
  } catch {
    return { title: "", description: "", durationSec: 0, isLive: false };
  }
}

async function videoInfo(kind: string, id: string): Promise<Info | null> {
  if (kind === "youtube") {
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
    return { key: `yt:${id}`, youtubeId: id, ...(await youtubeMeta(id)) };
  }
  const admin = getAdmin();
  if (!admin || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await admin.from("videos").select("title, description, provider, playback_id, visibility, status").eq("id", id).maybeSingle();
  if (!data || data.status !== "ready" || data.visibility === "private") return null;
  const yt = data.provider === "youtube" && data.playback_id ? String(data.playback_id) : null;
  const meta = yt ? await youtubeMeta(yt) : { durationSec: 0, isLive: false };
  return { key: yt ? `yt:${yt}` : `vyro:${id}`, youtubeId: yt, title: data.title ?? "", description: data.description ?? "", durationSec: meta.durationSec, isLive: meta.isLive };
}

const clock = (sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

/**
 * Gemini can read about 1M tokens per request; a video costs ~258 tokens per frame plus ~32 per second
 * of audio. Long videos are sampled at fewer frames per second, and very long ones are split into
 * parts that Gemini watches in parallel (timestamps stay relative to the full video).
 */
const CHUNK_SEC = 75 * 60;
const MAX_PARTS = 4;
async function watchYouTube(youtubeId: string, durationSec: number): Promise<string> {
  const uri = `https://www.youtube.com/watch?v=${youtubeId}`;
  const fps = durationSec > 0 && durationSec <= 20 * 60 ? 1 : durationSec > 0 && durationSec <= 60 * 60 ? 0.5 : 0.2;
  if (durationSec <= 90 * 60) {
    return generate({
      contents: [{ role: "user", parts: [{ file_data: { file_uri: uri }, video_metadata: { fps } }, { text: NOTES_PROMPT }] }],
      maxOutputTokens: 6000,
      lowMediaResolution: true,
      timeoutMs: 110_000,
    });
  }
  const parts: [number, number][] = [];
  for (let start = 0; start < durationSec && parts.length < MAX_PARTS; start += CHUNK_SEC) parts.push([start, Math.min(durationSec, start + CHUNK_SEC)]);
  const notes = await Promise.all(
    parts.map(([a, b], i) =>
      generate({
        contents: [{
          role: "user",
          parts: [
            { file_data: { file_uri: uri }, video_metadata: { start_offset: `${a}s`, end_offset: `${b}s`, fps } },
            { text: `${NOTES_PROMPT}\nThis is part ${i + 1} of the video, from ${clock(a)} to ${clock(b)}. Write every time as its position in the FULL video (between ${clock(a)} and ${clock(b)}).` },
          ],
        }],
        maxOutputTokens: 5000,
        lowMediaResolution: true,
        timeoutMs: 150_000,
      }).then((t) => `=== PART ${i + 1} (${clock(a)}–${clock(b)}) ===\n${t}`),
    ),
  );
  const covered = parts[parts.length - 1][1];
  return notes.join("\n\n") + (covered < durationSec ? `\n\n(Only the first ${clock(covered)} of ${clock(durationSec)} were analyzed.)` : "");
}

export async function POST(req: Request) {
  // Ask with Gemini is switched off for now. To turn it back on: set AI_ASK_ENABLED=1 in Vercel
  // and put <AskButton> back on the watch pages (YouTubeWatch.tsx and WatchView.tsx).
  if (process.env.AI_ASK_ENABLED !== "1") return NextResponse.json({ error: "disabled" }, { status: 404 });
  if (!isGeminiConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 501 });
  const b = (await req.json().catch(() => ({}))) as Body;
  const question = typeof b.question === "string" ? b.question.trim().slice(0, 500) : "";
  if (!question || (b.kind !== "youtube" && b.kind !== "vyro") || typeof b.id !== "string") return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "anon";
  if (limited(`q:${ip}`, 40, 60 * 60_000)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const info = await videoInfo(b.kind, b.id);
  if (!info) return NextResponse.json({ error: "video_unavailable" }, { status: 404 });

  // 1) Notes: from this server's cache, from the viewer's device, or by having Gemini watch the video.
  let notes = notesCache.get(info.key)?.notes ?? (typeof b.notes === "string" && b.notes.length > 50 ? b.notes.slice(0, 60_000) : null);
  let fresh = false;
  try {
    if (!notes) {
      if (info.youtubeId) {
        if (limited(`v:${ip}`, 8, 60 * 60_000)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
        if (info.isLive) return NextResponse.json({ error: "live_unsupported" }, { status: 422 });
        notes = await watchYouTube(info.youtubeId, info.durationSec);
      } else {
        notes = `TITLE: ${info.title}\nDESCRIPTION: ${info.description || "(none)"}\n(Only the title and description are available for this video.)`;
      }
      if (info.youtubeId && info.title) notes = `TITLE: ${info.title}\n${info.description ? `DESCRIPTION: ${info.description}\n` : ""}\n${notes}`;
      fresh = true;
      notesCache.set(info.key, { notes, at: Date.now() });
      if (notesCache.size > 300) notesCache.delete(notesCache.keys().next().value!);
    }

    // 2) Answer from the notes + the conversation so far.
    const history: GeminiContent[] = (Array.isArray(b.history) ? b.history : [])
      .filter((m) => (m.role === "user" || m.role === "model") && typeof m.text === "string")
      .slice(-8)
      .map((m) => ({ role: m.role as "user" | "model", parts: [{ text: m.text!.slice(0, 4000) }] }));
    const contents: GeminiContent[] = [
      { role: "user", parts: [{ text: `VIDEO NOTES (with timestamps):\n${notes}` }] },
      { role: "model", parts: [{ text: "Got it. Ask me anything about this video." }] },
      ...history,
      { role: "user", parts: [{ text: question }] },
    ];
    const lang = typeof b.lang === "string" ? b.lang.slice(0, 20) : "en";
    const answer = await generate({ system: SYSTEM(lang), contents, maxOutputTokens: 1200, timeoutMs: 25_000 });
    return NextResponse.json({ answer, notes: fresh ? notes : undefined });
  } catch (e) {
    if (e instanceof GeminiError) {
      console.error("gemini", e.status, e.detail);
      if (/exceeds the maximum number of tokens/i.test(e.detail)) return NextResponse.json({ error: "too_long" }, { status: 422 });
      if (/API key|API_KEY_INVALID|PERMISSION_DENIED.*key/i.test(e.detail)) return NextResponse.json({ error: "not_configured" }, { status: 501 });
      if (e.status === 400 || e.status === 403 || e.status === 404) return NextResponse.json({ error: fresh || !notes ? "video_unavailable" : "gemini_error" }, { status: 502 });
      if (e.status === 429) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    } else console.error(e);
    return NextResponse.json({ error: "gemini_error" }, { status: 502 });
  }
}
