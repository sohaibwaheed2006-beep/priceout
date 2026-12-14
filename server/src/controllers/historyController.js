// Controllers for "My history" (only for logged-in users).
import { clearHistory, deleteHistoryEntry, listHistory } from '../services/historyService.js';
import { ApiError, isObjectId } from '../utils/validate.js';

// GET /api/history
export async function getHistory(req, res) {
  res.json({ results: await listHistory(req.user) });
}

// DELETE /api/history/:id   removes one entry
export async function removeHistoryEntry(req, res) {
  if (!isObjectId(req.params.id)) throw new ApiError(400, 'Invalid history id');
  const removed = await deleteHistoryEntry(req.user, req.params.id);
  if (!removed) throw new ApiError(404, 'History entry not found');
  res.json({ ok: true });
}

// DELETE /api/history   removes everything
export async function removeAllHistory(req, res) {
  await clearHistory(req.user);
  res.json({ ok: true });
}
