import "server-only";

/**
 * Minimal Gemini API client (REST, generateContent).
 * Env: GEMINI_API_KEY (required), GEMINI_MODEL (optional, default gemini-3.5-flash-lite: the fastest),
 * GEMINI_FALLBACK_MODELS (optional, comma-separated, used when the main model is busy or slow).
 */
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);
const model = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
/** Backup models used when the main one is overloaded (503/500/429). */
const fallbacks = () => (process.env.GEMINI_FALLBACK_MODELS || "gemini-3.6-flash,gemini-3.8-flash").split(",").map((m) => m.trim()).filter(Boolean);
const busy = (status: number) => status === 503 || status === 500 || status === 429 || status === 504;

export type GeminiPart = { text: string } | { file_data: { file_uri: string; mime_type?: string }; video_metadata?: { start_offset?: string; end_offset?: string; fps?: number } };
export interface GeminiContent { role: "user" | "model"; parts: GeminiPart[] }

export class GeminiError extends Error {
  constructor(public status: number, public detail: string) {
    super(`Gemini ${status}`);
  }
}

export async function generate(opts: { system?: string; contents: GeminiContent[]; maxOutputTokens?: number; lowMediaResolution?: boolean; timeoutMs?: number }): Promise<string> {
  const body: Record<string, unknown> = {
    contents: opts.contents,
    generationConfig: {
      maxOutputTokens: opts.maxOutputTokens ?? 2048,
      // Watching and note-taking don't need long reasoning; keeps answers fast.
      thinkingConfig: { thinkingLevel: "low" },
      ...(opts.lowMediaResolution ? { mediaResolution: "MEDIA_RESOLUTION_LOW" } : {}),
    },
  };
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };

  let current = model();
  const call = async (b: Record<string, unknown>): Promise<Response> => {
    try {
      return await fetch(`${BASE}/${current}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body: JSON.stringify(b),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 90_000),
      });
    } catch (e) {
      // Timeouts count as "busy" so the next model gets a chance.
      return new Response(JSON.stringify({ error: String(e) }), { status: 504 });
    }
  };
  const withoutConfig = (b: Record<string, unknown>, field: string) => {
    const gc = { ...(b.generationConfig as Record<string, unknown>) };
    delete gc[field];
    return { ...b, generationConfig: gc };
  };

  const started = Date.now();
  let payload = body;
  let res = await call(payload);
  // Older models may not accept some settings; drop them and retry.
  for (let i = 0; i < 2 && res.status === 400; i++) {
    const t = await res.clone().text();
    if (/thinking/i.test(t)) payload = withoutConfig(payload, "thinkingConfig");
    else if (/mediaResolution|media_resolution/i.test(t)) payload = withoutConfig(payload, "mediaResolution");
    else break;
    res = await call(payload);
  }
  // Overloaded or too slow: try the backup models.
  if (busy(res.status)) {
    for (const m of fallbacks()) {
      if (!busy(res.status) && res.status !== 404) break;
      current = m;
      res = await call(payload);
    }
  }
  console.info(`gemini ${current} ${res.status} ${Date.now() - started}ms`);
  if (!res.ok) throw new GeminiError(res.status, (await res.text()).slice(0, 500));
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[]; promptFeedback?: { blockReason?: string } };
  const text = (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought && p.text).map((p) => p.text).join("").trim();
  if (!text) throw new GeminiError(422, j.promptFeedback?.blockReason ?? "empty");
  return text;
}
