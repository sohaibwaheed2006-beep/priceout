// Collection "wishlist": products a user saved, with the price on that day.
import mongoose from 'mongoose';

const wishlistSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // whose wishlist
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true }, // the product
  priceWhenSaved: { type: Number, required: true }, // compared with today's price, to show if it became cheaper
  date: { type: Date, default: Date.now },
});

// The same product only once per user
wishlistSchema.index({ user: 1, listing: 1 }, { unique: true });

export const WishlistItem = mongoose.model('WishlistItem', wishlistSchema, 'wishlist');
