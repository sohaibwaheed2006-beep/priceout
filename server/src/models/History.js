// Collection "history": what each logged-in user searched, opened and checked.
// Nothing is saved here for visitors without an account.
import mongoose from 'mongoose';

const historySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // whose history
  type: { type: String, enum: ['search', 'product', 'check'], required: true },
  key: { type: String, required: true }, // the same key again only updates the date (no duplicates)
  title: { type: String, required: true }, // search words or product title
  category: { type: String, default: null }, // search: the chosen category
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', default: null }, // the product, if there is one
  storeName: { type: String, default: null },
  price: { type: Number, default: null }, // product: its price, check: the price the shop asked
  verdict: { type: String, default: null }, // check: BEST, GOOD, FAIR, OVERPRICED or UNKNOWN
  date: { type: Date, required: true }, // the last time
});

// One entry per user for the same search, product or check
historySchema.index({ user: 1, type: 1, key: 1 }, { unique: true });
historySchema.index({ user: 1, date: -1 }); // a user's newest entries first

export const History = mongoose.model('History', historySchema, 'history');
