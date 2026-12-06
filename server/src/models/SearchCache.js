// Collection "searchcache": what the stores answered for a search, and when.
// If the same search comes again within 6 hours, we answer from here instead of asking the stores again.
import mongoose from 'mongoose';

const searchCacheSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, // "search words|category", e.g. "lawn suit|fashion"
  query: { type: String, required: true },
  category: { type: String, default: null },
  listings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Listing' }], // the products found
  // Which stores answered and how many products each one gave
  statuses: [
    {
      _id: false,
      store: String,
      storeName: String,
      ok: Boolean,
      count: Number,
      error: String,
    },
  ],
  fetchedAt: { type: Date, default: Date.now }, // when the stores were asked
});

export const SearchCache = mongoose.model('SearchCache', searchCacheSchema, 'searchcache');
