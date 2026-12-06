// Collection "shops": real physical shops from OpenStreetMap, with their address and location.
import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    osmId: { type: String, required: true, unique: true }, // OpenStreetMap id, e.g. "node/123456"
    name: { type: String, required: true },
    kind: { type: String, default: 'other' }, // electronics | fashion | grocery | beauty | home | mall | other
    shopTag: String, // the raw OpenStreetMap shop type, e.g. "mobile_phone"
    // GeoJSON point. Note the order: [longitude, latitude]
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    address: String,
    phone: String,
    website: String,
    openingHours: String,
    storeId: { type: String, default: null }, // set when this shop is a branch of one of our 14 stores
  },
  { timestamps: true }
);

// A 2dsphere index lets MongoDB find the nearest shops to a point ($geoNear)
shopSchema.index({ location: '2dsphere' });

export const Shop = mongoose.model('Shop', shopSchema);
