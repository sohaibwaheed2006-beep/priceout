// Controller for real shops near a location.
import { findNearbyShops } from '../services/nearbyService.js';
import { CATEGORIES } from '../scrapers/stores.js';
import { ApiError, parseIntParam } from '../utils/validate.js';
import { parseLatLng } from '../utils/geo.js';

// GET /api/nearby?lat=33.69&lng=73.04&kind=fashion&radius=10&stores=alfatah,outfitters
export async function nearby(req, res) {
  const origin = parseLatLng(req.query.lat, req.query.lng, { required: true });

  const kind = req.query.kind || null;
  if (kind && !CATEGORIES.includes(kind)) throw new ApiError(400, 'Unknown shop kind');

  const radiusKm = parseIntParam(req.query.radius, 'radius', { min: 1, max: 30, fallback: 8 });
  const storeIds = req.query.stores ? String(req.query.stores).split(',').slice(0, 20) : null;

  const result = await findNearbyShops(origin, { kind, storeIds, radiusKm });
  res.json({ origin, ...result });
}
