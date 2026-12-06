// Collection "listingprices": the price of a listing on each day it was seen.
// All these saved prices are used to work out the fair price range.
import mongoose from 'mongoose';

const listingPriceSchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true }, // which listing
  date: { type: Date, required: true }, // the day (midnight UTC)
  price: { type: Number, required: true, min: 0 },
  inStock: { type: Boolean, default: true },
});

// Only one price per listing per day
listingPriceSchema.index({ listing: 1, date: 1 }, { unique: true });

export const ListingPrice = mongoose.model('ListingPrice', listingPriceSchema, 'listingprices');
