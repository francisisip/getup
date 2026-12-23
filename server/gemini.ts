import { env } from './lib.js'

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } }

/** `reason` is why there is no answer, so each function can word its own message. */
export type Answer =
  { ok: true; value: unknown } | { ok: false; reason: 'busy' | 'key' | 'timeout' | 'failed' }

/** Asks one Gemini model for JSON in a fixed shape. The answer still has to be checked by the caller. */
export async function askGemini(
  model: string,
  { parts, schema, timeout }: { parts: Part[]; schema: object; timeout: number },
): Promise<Answer> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'x-goog-api-key': env('GEMINI_API_KEY') ?? '', 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema },
    }),
    signal: AbortSignal.timeout(timeout),
  }).catch(() => null)
  if (!res) return { ok: false, reason: 'timeout' }
  if (!res.ok) {
    const why = (await res.text().catch(() => '')).slice(0, 300)
    console.error('Gemini', model, res.status, why)
    if (/API_KEY_INVALID|API key not valid/i.test(why)) return { ok: false, reason: 'key' }
    return { ok: false, reason: res.status === 429 ? 'busy' : 'failed' }
  }
  try {
    const out = await res.json()
    const answer = (out.candidates[0].content.parts as { text?: string; thought?: boolean }[])
      .filter((p) => p.text && !p.thought)
      .map((p) => p.text)
      .join('')
    return { ok: true, value: JSON.parse(answer) }
  } catch {
    return { ok: false, reason: 'failed' }
  }
}
