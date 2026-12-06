// Talks to the Google Gemini AI over its REST API (plain fetch, no extra library).
// We always ask for JSON in a fixed shape (a "schema"), so the answer is easy to use.
import { config } from '../config/env.js';

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models';

// If the main model is busy, these lighter models are tried next
const BACKUP_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];

// Errors where trying another model makes sense: not found, too many requests, server busy
const TRY_NEXT_MODEL_STATUS = [404, 429, 500, 503];

/** Is an API key set? Without one, the app uses its rule-based answers instead. */
export function aiEnabled() {
  return Boolean(config.geminiApiKey);
}

/**
 * Sends `prompt` to Gemini and returns its answer as a JavaScript object that follows `schema`.
 * Throws an error if every model fails; the caller then uses its rule-based answer.
 */
export async function generateJson({ prompt, schema, timeoutMs = 15000 }) {
  if (!aiEnabled()) throw new Error('Gemini API key is not configured');

  const models = [...new Set([config.geminiModel, ...BACKUP_MODELS])]; // main model first, no duplicates
  let lastError;

  for (const model of models) {
    try {
      const res = await fetch(`${GEMINI_API}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.geminiApiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.2 },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const error = new Error(`Gemini error ${res.status}: ${body?.error?.message || res.statusText}`);
        error.status = res.status;
        throw error;
      }

      // The answer text is inside candidates[0].content.parts
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const text = parts.map((part) => part.text || '').join('');
      if (!text) throw new Error('Gemini returned an empty answer');
      return JSON.parse(text);
    } catch (err) {
      lastError = err;
      const tryNext = TRY_NEXT_MODEL_STATUS.includes(err.status) || err.name === 'TimeoutError';
      if (!tryNext) throw err;
    }
  }
  throw lastError;
}
