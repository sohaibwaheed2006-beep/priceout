// Real shops near the shopper.
//  1. Real shop data is downloaded from OpenStreetMap (free) and saved in MongoDB.
//  2. MongoDB's $geoNear lists the saved shops nearest first.
import { config } from '../config/env.js';
import { Shop } from '../models/Shop.js';
import { ShopArea } from '../models/ShopArea.js';
import { STORES } from '../scrapers/stores.js';
import { distanceKm } from '../utils/geo.js';

// OpenStreetMap shop type -> our category
const SHOP_KINDS = {
  mobile_phone: 'electronics', electronics: 'electronics', computer: 'electronics', hifi: 'electronics',
  appliance: 'home', houseware: 'home', furniture: 'home', variety_store: 'home', interior_decoration: 'home',
  clothes: 'fashion', boutique: 'fashion', fashion: 'fashion', shoes: 'fashion', fabric: 'fashion', bag: 'fashion',
  supermarket: 'grocery', convenience: 'grocery', grocery: 'grocery', greengrocer: 'grocery',
  cosmetics: 'beauty', beauty: 'beauty', perfumery: 'beauty', chemist: 'beauty',
  department_store: 'mall', mall: 'mall',
};

// Branch names of our stores, used to spot their physical shops by name.
// Very short names like "j." are skipped because they would match too many shops.
const BRANCHES = [];
for (const store of STORES) {
  for (const name of store.branchNames) {
    if (name.length >= 5) BRANCHES.push({ storeId: store.id, name });
  }
}

// Which of our stores is this shop a branch of? (null if none)
function storeIdForShopName(shopName) {
  const lower = shopName.toLowerCase();
  const branch = BRANCHES.find((b) => lower.includes(b.name));
  return branch ? branch.storeId : null;
}

// ---- Step 1: download shops from OpenStreetMap ----

// Overpass is OpenStreetMap's search service. If one server is busy we try the next one.
const OVERPASS_SERVERS = [
  config.overpassUrl,
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
// Nominatim is OpenStreetMap's address search. We use it only when Overpass is down.
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_QUERIES = {
  electronics: ['mobile phone shop', 'electronics shop', 'computer shop'],
  fashion: ['clothes shop', 'boutique', 'shoes shop'],
  grocery: ['supermarket', 'grocery'],
  beauty: ['cosmetics shop', 'chemist'],
  home: ['appliance shop', 'furniture shop'],
};
const REQUEST_HEADERS = { 'User-Agent': config.scraperUserAgent };

// Overpass query: shops of our kinds within 8 km, plus branches of our stores within 25 km
function buildOverpassQuery(lat, lng) {
  const kinds = Object.keys(SHOP_KINDS).join('|');
  const brands = [...new Set(BRANCHES.map((b) => b.name.replace(/[^\w\s-]/g, '')))].join('|');
  return `[out:json][timeout:25];
(
  nwr["shop"~"^(${kinds})$"]["name"](around:8000,${lat},${lng});
  nwr["shop"]["name"~"${brands}",i](around:25000,${lat},${lng});
);
out center tags 800;`;
}

/** Main source: one Overpass request returns every kind of shop around the point. */
async function loadFromOverpass(lat, lng) {
  const body = `data=${encodeURIComponent(buildOverpassQuery(lat, lng))}`;

  for (const server of OVERPASS_SERVERS) {
    try {
      const res = await fetch(server, {
        method: 'POST',
        headers: { ...REQUEST_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(8000), // a healthy server answers in 1-5 seconds
      });
      // A busy server can answer with an HTML error page instead of JSON, so check the type
      const isJson = res.headers.get('content-type')?.includes('json');
      if (!res.ok || !isJson) continue;

      const data = await res.json();
      const elements = data.elements || [];
      // A shop can be a point (lat/lon) or a building (we use its center)
      return elements.map((el) => {
        const point = el.type === 'node' ? { lat: el.lat, lon: el.lon } : el.center;
        if (!point) return undefined;
        return { osmId: `${el.type}/${el.id}`, lat: point.lat, lng: point.lon, tags: el.tags || {} };
      });
    } catch {
      // this server failed, try the next one
    }
  }
  throw new Error('all Overpass servers are busy');
}

/** Backup source: a few Nominatim searches (its rules allow at most 1 request per second). */
async function loadFromNominatim(lat, lng, { kind, storeIds }) {
  const d = 0.12; // a box of about 13 km around the point
  const viewbox = [lng - d, lat + d, lng + d, lat - d].join(',');

  // What to search for: store names, or shop types of the wanted category (or one of each, plus malls)
  let queries;
  if (storeIds) {
    queries = [];
    for (const id of storeIds) {
      const branch = BRANCHES.find((b) => b.storeId === id);
      if (branch) queries.push(branch.name);
    }
  } else if (kind) {
    queries = [...NOMINATIM_QUERIES[kind], 'mall'];
  } else {
    queries = [...Object.values(NOMINATIM_QUERIES).map((list) => list[0]), 'mall'];
  }

  const found = [];
  let answers = 0;
  for (const q of queries) {
    const url = `${NOMINATIM_URL}?format=jsonv2&extratags=1&limit=40&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: REQUEST_HEADERS, signal: AbortSignal.timeout(10000) });
    if (res.ok) {
      answers += 1;
      for (const place of await res.json()) {
        if (place.category !== 'shop' || !place.name) continue;
        found.push({
          osmId: `${place.osm_type}/${place.osm_id}`,
          lat: Number(place.lat),
          lng: Number(place.lon),
          tags: { name: place.name, shop: place.type, ...(place.extratags || {}), address: place.display_name },
        });
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1100)); // wait 1.1 s between requests
  }
  if (queries.length > 0 && answers === 0) throw new Error('map servers are busy');
  return found;
}

// Builds a readable address from OpenStreetMap tags
function addressFromTags(tags) {
  if (tags['addr:full']) return tags['addr:full'];
  const parts = [tags['addr:housenumber'], tags['addr:street'], tags['addr:place'], tags['addr:suburb'], tags['addr:city']];
  const joined = parts.filter(Boolean).join(', ');
  if (joined) return joined;
  // Nominatim gives one long "display_name": keep the middle part (street, area, city)
  return tags.address?.split(',').slice(1, 4).join(',').trim();
}

/** Saves downloaded shops in MongoDB (insert new ones, update known ones). */
async function saveShops(elements) {
  const updates = [];
  for (const el of elements) {
    if (!el || !el.tags.name) continue; // skip shops without a name
    const { osmId, lat, lng, tags } = el;
    updates.push({
      updateOne: {
        filter: { osmId },
        update: {
          $set: {
            name: tags.name,
            shopTag: tags.shop,
            kind: SHOP_KINDS[tags.shop] || 'other',
            location: { type: 'Point', coordinates: [lng, lat] }, // GeoJSON order: [lng, lat]
            address: addressFromTags(tags) || null,
            phone: tags.phone || tags['contact:phone'] || null,
            website: tags.website || tags['contact:website'] || null,
            openingHours: tags.opening_hours || null,
            storeId: storeIdForShopName(tags.name),
          },
        },
        upsert: true,
      },
    });
  }
  if (updates.length > 0) await Shop.bulkWrite(updates);
}

// We remember in MongoDB (collection "shopareas") which areas were downloaded, so each area is downloaded
// at most once a week, even after the server restarts.
// An "area" is a grid cell of about 5 km (lat/lng rounded to 0.05).
const AREA_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
let overpassDownUntil = 0; // after Overpass fails, skip it for 10 minutes

// Was at least one of these keys downloaded in the last 7 days?
async function wasDownloadedRecently(keys) {
  const oldestAllowed = new Date(Date.now() - AREA_REFRESH_MS);
  const area = await ShopArea.findOne({ key: { $in: keys }, downloadedAt: { $gte: oldestAllowed } }).lean();
  return area !== null;
}

async function rememberDownload(key) {
  await ShopArea.updateOne({ key }, { $set: { downloadedAt: new Date() } }, { upsert: true });
}

/** Makes sure MongoDB has the real shops around this point. */
async function ensureShopsAround(lat, lng, need = {}) {
  const cell = `${Math.round(lat * 20) / 20},${Math.round(lng * 20) / 20}`;
  const allKey = `${cell}|all`; // Overpass downloads everything in the area at once
  const what = need.storeIds ? need.storeIds.join('+') : need.kind || 'any';
  const needKey = `${cell}|${what}`; // Nominatim downloads only what was asked
  if (await wasDownloadedRecently([allKey, needKey])) return;

  // Try Overpass first
  if (Date.now() > overpassDownUntil) {
    try {
      await saveShops(await loadFromOverpass(lat, lng));
      await rememberDownload(allKey);
      return;
    } catch {
      overpassDownUntil = Date.now() + 10 * 60 * 1000;
    }
  }

  // Overpass is down: use Nominatim for what was asked
  await saveShops(await loadFromNominatim(lat, lng, need));
  await rememberDownload(needKey);
}

// ---- Step 2: list the nearest shops from MongoDB ----

// The shape of one shop as the website receives it
function toShopCard(shop, origin) {
  const [lng, lat] = shop.location.coordinates;
  const store = STORES.find((s) => s.id === shop.storeId);
  return {
    id: String(shop._id),
    name: shop.name,
    kind: shop.kind,
    storeId: shop.storeId,
    storeName: store ? store.name : null,
    lat,
    lng,
    distanceKm: Math.round(distanceKm(origin.lat, origin.lng, lat, lng) * 10) / 10, // one decimal
    address: shop.address,
    phone: shop.phone,
    openingHours: shop.openingHours,
  };
}

/**
 * Real shops near a point, nearest first.
 *  kind:     only shops of this category (malls and our stores' branches are always included)
 *  storeIds: only branches of these stores
 */
export async function findNearbyShops({ lat, lng }, { kind, storeIds, radiusKm = 8, limit = 60 } = {}) {
  let warning = null;
  try {
    await ensureShopsAround(lat, lng, { kind, storeIds });
  } catch (err) {
    warning = `Live map data unavailable (${err.message}). Showing saved shops.`;
  }

  // Filter for the shops we want
  const filter = {};
  if (storeIds?.length) {
    filter.storeId = { $in: storeIds };
  } else if (kind) {
    filter.$or = [{ kind: { $in: [kind, 'mall'] } }, { storeId: { $ne: null } }];
  }

  // $geoNear uses the 2dsphere index to return shops sorted by distance
  const shops = await Shop.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceM',
        maxDistance: radiusKm * 1000, // metres
        query: filter,
        spherical: true,
      },
    },
    { $limit: limit * 2 },
  ]);

  // OpenStreetMap sometimes has the same shop twice (as a point and as a building).
  // Keep only one shop with the same name within 200 m.
  const cards = [];
  for (const shop of shops) {
    const card = toShopCard(shop, { lat, lng });
    const duplicate = cards.some(
      (c) => c.name.toLowerCase() === card.name.toLowerCase() && distanceKm(c.lat, c.lng, card.lat, card.lng) < 0.2
    );
    if (!duplicate) cards.push(card);
  }
  return { shops: cards.slice(0, limit), warning };
}
