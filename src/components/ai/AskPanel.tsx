"use client";


import { tr } from "@/lib/i18n";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/format";
import { seekPlayer } from "@/lib/player-events";

export interface AskTarget { kind: "youtube" | "vyro"; id: string; title: string }
interface Msg { role: "user" | "model"; text: string }

const CHIPS = ["Summarize this video", "Key moments with times", "What's the main point?", "Explain it simply"];
const notesKey = (t: AskTarget) => `vyro.ai-notes:${t.kind}:${t.id}`;

const ERRORS: Record<string, string> = {
  not_configured: "Ask with Gemini isn't turned on yet.",
  rate_limited: "You've asked a lot in a short time. Try again in a few minutes.",
  video_unavailable: "Gemini can't watch this video (it may be private, age-restricted or too long).",
  gemini_error: "Gemini couldn't answer right now. Try again.",
  too_long: "This video is too long for Gemini to watch in one go. Try a shorter video.",
  live_unsupported: "Gemini can't watch live streams. Try again when the live has ended.",
};

/** Ask Gemini about the video: summaries, key moments (tap a time to jump there) and questions. */
export function AskPanel({ open, onClose, target }: { open: boolean; onClose: () => void; target: AskTarget }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<null | "watching" | "thinking">(null);
  const [error, setError] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    setTimeout(() => field.current?.focus(), 50);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [msgs, busy]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setError("");
    setInput("");
    const history = msgs.slice(-8);
    setMsgs((m) => [...m, { role: "user", text: question }]);
    let notes: string | null = null;
    try { notes = localStorage.getItem(notesKey(target)); } catch {}
    setBusy(notes ? "thinking" : "watching");
    try {
      const r = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: target.kind, id: target.id, question, history, notes, lang: navigator.language }),
      });
      const d = (await r.json().catch(() => ({}))) as { answer?: string; notes?: string; error?: string };
      if (!r.ok || !d.answer) throw new Error(d.error || "gemini_error");
      if (d.notes) { try { localStorage.setItem(notesKey(target), d.notes); } catch {} }
      setMsgs((m) => [...m, { role: "model", text: d.answer! }]);
    } catch (e) {
      setError(ERRORS[(e as Error).message] ?? ERRORS.gemini_error);
      setMsgs((m) => m.slice(0, -1));
      setInput(question);
    } finally {
      setBusy(null);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-end bg-black/50 lg:items-stretch lg:bg-transparent" onClick={onClose}>
      <section
        role="dialog"
        aria-label={tr("Ask Gemini about this video")}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[72dvh] w-full flex-col rounded-t-3xl bg-charcoal shadow-2xl ring-1 ring-steel lg:mt-[var(--header-h)] lg:h-auto lg:w-[420px] lg:rounded-none lg:rounded-tl-3xl"
      >
        <header className="flex items-center gap-3 border-b border-steel px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#4285f4] via-[#9b72cb] to-[#d96570] text-white"><Sparkles className="h-[18px] w-[18px]" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight">{tr("Ask Gemini")}</p>
            <p className="truncate text-xs text-fog">{target.title}</p>
          </div>
          <button onClick={onClose} aria-label={tr("Close")} className="grid h-9 w-9 place-items-center rounded-full hover:bg-graphite"><X className="h-5 w-5" /></button>
        </header>

        <div ref={list} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {msgs.length === 0 && !busy && (
            <div>
              <p className="text-sm text-fog">{tr("Ask anything about this video. Gemini watches it and answers with the moments where things happen.")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {CHIPS.map((c) => (
                  <button key={c} onClick={() => ask(c)} className="rounded-full bg-graphite px-3.5 py-2 text-left text-sm font-semibold hover:bg-steel">{c}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) =>
            m.role === "user" ? (
              <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-volt px-3.5 py-2 text-sm text-volt-ink">{m.text}</p>
            ) : (
              <div key={i} className="max-w-[95%] text-[14.5px] leading-relaxed"><Answer text={m.text} /></div>
            ),
          )}
          {busy && (
            <p className="flex items-center gap-2 text-sm text-fog">
              <Loader2 className="h-4 w-4 animate-spin" />
              {busy === "watching" ? tr("Gemini is watching the video. The first answer on a long video can take a minute or two…") : tr("Thinking…")}
            </p>
          )}
          {error && <p className="rounded-xl bg-graphite px-3 py-2 text-sm text-fog">{error}</p>}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="border-t border-steel p-3">
          <div className="flex items-end gap-2 rounded-2xl bg-graphite p-1.5 pl-3.5 ring-1 ring-steel focus-within:ring-paper">
            <textarea
              ref={field}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
              rows={1}
              maxLength={500}
              placeholder={tr("Ask about this video…")}
              aria-label={tr("Your question")}
              className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent py-2 text-sm outline-none"
            />
            <button disabled={!input.trim() || !!busy} aria-label={tr("Send")} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper text-ink disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
          </div>
          <p className="mt-2 text-center text-[11px] text-mist">{tr("Answers come from Gemini and can be wrong.")}</p>
        </form>
      </section>
    </div>
  );
}

const TIME = /\[?\b(\d{1,2}:)?\d{1,2}:\d{2}\b\]?/g;
function toSeconds(s: string) {
  return s.replace(/[[\]]/g, "").split(":").map(Number).reduce((a, n) => a * 60 + n, 0);
}

/** Light formatting: paragraphs, "- " bullets, **bold**, and clickable [mm:ss] times. */
function Answer({ text }: { text: string }) {
  const lines = text.replace(/\r/g, "").split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const bullet = /^\s*([-*•]|\d+\.)\s+/.test(line);
        const body = line.replace(/^\s*([-*•])\s+/, "").replace(/^#+\s*/, "").replace(/,?\s*\[(SUMMARY|TIMELINE|SPEAKERS|TITLE|DESCRIPTION)\]/gi, "");
        if (!body.trim()) return <div key={i} className="h-1" />;
        return (
          <p key={i} className={cn(bullet && "relative pl-4")}>
            {bullet && <span className="absolute left-0 text-fog">•</span>}
            <Inline text={body} />
          </p>
        );
      })}
    </div>
  );
}

function Inline({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TIME)) {
    const i = m.index ?? 0;
    if (i > last) parts.push(<Bold key={`t${i}`} text={text.slice(last, i)} />);
    const sec = toSeconds(m[0]);
    parts.push(
      <button key={`b${i}`} onClick={() => seekPlayer(sec)} className="mx-0.5 rounded-md bg-volt/15 px-1.5 py-0.5 font-semibold tabular-nums text-volt hover:bg-volt/25">
        {m[0].replace(/[[\]]/g, "")}
      </button>,
    );
    last = i + m[0].length;
  }
  if (last < text.length) parts.push(<Bold key="end" text={text.slice(last)} />);
  return <>{parts}</>;
}

function Bold({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") && s.endsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : <Fragment key={i}>{s}</Fragment>))}</>;
}
