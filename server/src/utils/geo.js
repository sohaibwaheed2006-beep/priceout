// Location helpers: distance between two points and checking lat/lng from a request.
import { ApiError } from './validate.js';

// Straight-line distance in km between two points on Earth (haversine formula)
export function distanceKm(lat1, lng1, lat2, lng2) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const EARTH_RADIUS_KM = 6371;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Reads lat and lng from a request. Returns null when both are missing (unless required).
export function parseLatLng(latValue, lngValue, { required = false } = {}) {
  const latMissing = latValue === undefined || latValue === '';
  const lngMissing = lngValue === undefined || lngValue === '';
  if (latMissing && lngMissing) {
    if (required) throw new ApiError(400, 'A location (lat, lng) is required');
    return null;
  }

  const lat = Number(latValue);
  const lng = Number(lngValue);
  const valid = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (!valid) throw new ApiError(400, 'Location must be valid "lat" and "lng" numbers');
  return { lat, lng };
}
