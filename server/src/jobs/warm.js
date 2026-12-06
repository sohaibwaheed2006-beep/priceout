// `npm run warm`: asks the stores for some popular searches once and saves the real prices,
// so the home page (sales, suggestions, price ranges) has data before the first visitor.
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { searchEverywhere } from '../services/searchService.js';

const POPULAR_SEARCHES = [
  'iphone 16', 'samsung galaxy', 'infinix hot', 'redmi note', 'airpods', 'led tv', 'air fryer',
  'lawn suit', 'kurta', 'tshirt', 'face wash', 'perfume', 'cooking oil',
];

await connectDB();
console.log('[warm] asking the stores for popular searches (about 1 minute)...');

let done = 0;
for (const query of POPULAR_SEARCHES) {
  try {
    await searchEverywhere(query, { refresh: true });
    done += 1;
  } catch (err) {
    console.error(`[warm] "${query}" failed: ${err.message}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 3000)); // wait 3 seconds, to be gentle with the stores
}

console.log(`[warm] done: ${done}/${POPULAR_SEARCHES.length} searches saved`);
await mongoose.disconnect();
