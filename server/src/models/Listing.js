// Collection "listings": one product at one real store, as our scraper last saw it.
import mongoose from 'mongoose';

const listingSchema = new mongoose.Schema(
  {
    store: { type: String, required: true }, // store id, e.g. "alfatah"
    storeName: { type: String, required: true }, // e.g. "Al-Fatah"
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, unique: true }, // the product page (one listing per URL)
    image: String,
    price: { type: Number, required: true, min: 0 }, // in PKR
    originalPrice: { type: Number, min: 0 }, // the "was" price when the store shows a sale
    inStock: { type: Boolean, default: true },
    category: { type: String, default: null },
    lastSeen: { type: Date, default: Date.now }, // when the scraper last saw this price
    hidden: { type: Boolean, default: false }, // true = a manager hid this wrong product from the website
    aiAdvice: { text: String, generatedAt: Date, basis: String }, // saved Gemini advice (to avoid asking again)
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Indexes make these searches fast
listingSchema.index({ title: 'text' }); // text search on titles (finding the same product at other stores)
listingSchema.index({ store: 1 });
listingSchema.index({ lastSeen: -1 }); // newest first

export const Listing = mongoose.model('Listing', listingSchema);
