// Collection "reports": problems with a product that users told us about. Managers handle them.
import mongoose from 'mongoose';

export const REPORT_REASONS = ['price', 'details', 'unavailable', 'other'];
// open = nobody looked at it yet, accepted = the product was hidden, rejected = the product is fine
export const REPORT_STATUS = ['open', 'accepted', 'rejected'];

const reportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who reported it
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true }, // the product
  reason: { type: String, enum: REPORT_REASONS, required: true },
  comment: { type: String, default: '' },
  status: { type: String, enum: REPORT_STATUS, default: 'open' },
  handledBy: { type: String, default: null }, // name of the manager or admin
  handledAt: { type: Date, default: null },
  date: { type: Date, default: Date.now },
});

reportSchema.index({ status: 1, date: -1 }); // the reports page: one status, newest first
reportSchema.index({ listing: 1, user: 1 }); // "did this user already report this product?"

export const Report = mongoose.model('Report', reportSchema);
