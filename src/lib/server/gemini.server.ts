import "server-only";

/**
 * Minimal Gemini API client (REST, generateContent).
 * Env: GEMINI_API_KEY (required), GEMINI_MODEL (optional, default gemini-3.8-flash).
 */
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export const isGeminiConfigured = () => Boolean(process.env.GEMINI_API_KEY);
const model = () => process.env.GEMINI_MODEL || "gemini-3.8-flash";
/** Backup models used when the main one is overloaded (503/500/429). */
const fallbacks = () => (process.env.GEMINI_FALLBACK_MODELS || "gemini-3.6-flash,gemini-3.5-flash").split(",").map((m) => m.trim()).filter(Boolean);
const busy = (status: number) => status === 503 || status === 500 || status === 429 || status === 504;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type GeminiPart = { text: string } | { file_data: { file_uri: string; mime_type?: string } };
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
      ...(opts.lowMediaResolution ? { mediaResolution: "MEDIA_RESOLUTION_LOW" } : {}),
    },
  };
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };

  let current = model();
  const call = async (b: Record<string, unknown>) =>
    fetch(`${BASE}/${current}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
      body: JSON.stringify(b),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 110_000),
    });

  let res = await call(body);
  // Overloaded: retry the same model once, then try the backup models.
  if (busy(res.status)) {
    await sleep(1500);
    res = await call(body);
    for (const m of fallbacks()) {
      if (!busy(res.status) && res.status !== 404) break;
      current = m;
      res = await call(body);
    }
  }
  if (res.status === 400 && opts.lowMediaResolution) {
    // Some models don't accept mediaResolution; retry without it.
    const t = await res.clone().text();
    if (/mediaResolution|media_resolution/i.test(t)) {
      const gc = { ...(body.generationConfig as Record<string, unknown>) };
      delete gc.mediaResolution;
      res = await call({ ...body, generationConfig: gc });
    }
  }
  if (!res.ok) throw new GeminiError(res.status, (await res.text()).slice(0, 500));
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[]; promptFeedback?: { blockReason?: string } };
  const text = (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought && p.text).map((p) => p.text).join("").trim();
  if (!text) throw new GeminiError(422, j.promptFeedback?.blockReason ?? "empty");
  return text;
}
