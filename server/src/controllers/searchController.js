// Controllers for searching: check the request, call the service, send JSON back.
import { searchEverywhere, suggestFromSaved } from '../services/searchService.js';
import { understandDescription } from '../services/aiService.js';
import { saveHistory } from '../services/historyService.js';
import { CATEGORIES } from '../scrapers/stores.js';
import { ApiError, parseIntParam, requireString } from '../utils/validate.js';

// "" or "all" means no category; anything else must be one of our categories
function parseCategory(value) {
  if (value === undefined || value === '' || value === 'all') return null;
  if (!CATEGORIES.includes(value)) {
    throw new ApiError(400, `"category" must be one of: ${CATEGORIES.join(', ')}`);
  }
  return value;
}

// GET /api/search?q=lawn suit&category=fashion&refresh=1
export async function search(req, res) {
  const q = requireString(req.query.q, 'q', { min: 2, max: 80 });
  const category = parseCategory(req.query.category);
  const refresh = req.query.refresh === '1'; // "Check stores again" button
  const result = await searchEverywhere(q, { category, refresh });
  await saveHistory(req.user, { type: 'search', key: `${q.toLowerCase()}|${category || ''}`, title: q, category });
  res.json(result);
}

// GET /api/suggest?q=kurta   (instant, from saved listings only)
export async function suggest(req, res) {
  const q = requireString(req.query.q, 'q', { min: 2, max: 80 });
  const limit = parseIntParam(req.query.limit, 'limit', { min: 1, max: 10, fallback: 6 });
  res.json({ results: await suggestFromSaved(q, limit) });
}

// POST /api/ai/describe   body: { text: "kala kurta under 3000" }
export async function describe(req, res) {
  const text = requireString(req.body?.text, 'text', { min: 3, max: 500 });
  res.json(await understandDescription(text));
}
