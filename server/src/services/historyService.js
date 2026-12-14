// Saving and reading the history of logged-in users.
import { History } from '../models/History.js';

const MAX_SHOWN = 50; // the history page shows the newest 50 entries

/**
 * Saves one entry. Visitors who are not logged in have no user, so nothing is saved for them.
 * Example: saveHistory(req.user, { type: 'search', key: 'kurta|', title: 'kurta' })
 */
export async function saveHistory(user, { type, key, ...details }) {
  if (!user) return;
  try {
    // upsert: insert a new entry, or update the old one when the same thing is done again
    await History.updateOne(
      { user: user._id, type, key },
      { $set: { ...details, date: new Date() } },
      { upsert: true }
    );
  } catch (err) {
    // A history problem must never break the search itself
    console.error('[history] not saved:', err.message);
  }
}

export async function listHistory(user) {
  const entries = await History.find({ user: user._id }).sort({ date: -1 }).limit(MAX_SHOWN).lean();
  return entries.map((entry) => ({
    id: String(entry._id),
    type: entry.type,
    title: entry.title,
    category: entry.category,
    listingId: entry.listing ? String(entry.listing) : null,
    storeName: entry.storeName,
    price: entry.price,
    verdict: entry.verdict,
    date: entry.date,
  }));
}

// `user` is part of both filters, so nobody can delete another person's history
export async function deleteHistoryEntry(user, id) {
  const result = await History.deleteOne({ _id: id, user: user._id });
  return result.deletedCount === 1;
}

export async function clearHistory(user) {
  await History.deleteMany({ user: user._id });
}
