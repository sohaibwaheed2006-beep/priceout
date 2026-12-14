// Collection "shopareas": which map areas were already downloaded from OpenStreetMap, and when.
// Because this is saved in MongoDB, the same area is not downloaded again when the server restarts.
import mongoose from 'mongoose';

const shopAreaSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true }, // "area|what", e.g. "33.7,73.05|electronics"
  downloadedAt: { type: Date, required: true },
});

export const ShopArea = mongoose.model('ShopArea', shopAreaSchema, 'shopareas');
