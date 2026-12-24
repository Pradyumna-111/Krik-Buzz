import { generateJson } from '../llm.js';

const PROFANITY = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt',
  'chutiya', 'bhosdi', 'madarchod', 'behenchod', 'gandu', 'randi',
];
const SLUR_PAT = /\b(n[\W_]*i[\W_]*g{2,}|f[\W_]*a[\W_]*g{2,})\b/i;

// Fast local check — blocks the obvious stuff without an LLM round-trip.
function localBlock(text) {
  const t = text.toLowerCase();
  if (SLUR_PAT.test(text)) return 'slur';
  if (PROFANITY.some(w => t.includes(w))) return 'profanity';
  return null;
}

export async function moderate(text) {
  const local = localBlock(text);
  if (local) return { blocked: true, reason: local };

  const system = `You are a chat moderator for a cricket app. Decide if the message is abusive, hateful, sexual, or targeted harassment. Respond with JSON only: {"blocked": boolean, "reason": "clean"|"abuse"|"hate"|"sexual"|"spam"}.`;
  const result = await generateJson({ system, user: text, temperature: 0, maxTokens: 50 });
  if (!result) return { blocked: false, reason: 'clean' }; // no LLM key → local-only mode
  return { blocked: Boolean(result.blocked), reason: result.reason ?? 'clean' };
}
