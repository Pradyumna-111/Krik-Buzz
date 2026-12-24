// Provider-agnostic LLM wrapper. Defaults to Gemini (free tier via REST).
// Returns null when no key is configured — callers must have a fallback.

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function generate({ system, user, model = 'gemini-1.5-flash', temperature = 0.4, maxTokens = 160 }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${GEMINI_URL}/${model}:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    });
    if (!res.ok) { console.warn('[llm] http', res.status); return null; }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('').trim();
    return text || null;
  } catch (e) {
    console.warn('[llm] error', e.message);
    return null;
  }
}

export async function generateJson(args) {
  const raw = await generate({ ...args, maxTokens: args.maxTokens ?? 300 });
  if (!raw) return null;
  // Gemini likes wrapping JSON in fences.
  const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(cleaned); } catch { return null; }
}

export const llmEnabled = () => Boolean(process.env.GEMINI_API_KEY);
