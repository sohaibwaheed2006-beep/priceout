// Every API endpoint and the controller function that answers it.
// All paths here start with /api (set in app.js).
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { describe, search, suggest } from '../controllers/searchController.js';
import { getAdvice, getDeals, getItem, getStores } from '../controllers/itemController.js';
import { nearby } from '../controllers/nearbyController.js';
import { priceCheck } from '../controllers/priceCheckController.js';
import { aiEnabled } from '../services/gemini.js';
import { Listing } from '../models/Listing.js';

const router = Router();

// Stricter limits for routes that contact real store websites or the AI (per 10 minutes)
const storeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  message: { error: { message: 'Too many searches. Please wait a few minutes.' } },
});
const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  message: { error: { message: 'Too many AI requests. Please wait a few minutes.' } },
});

// Is the API, the database and the AI working?
router.get('/health', async (req, res) => {
  // Test the database with one small real query. Mongoose's own status flag can wrongly
  // say "disconnected" for a moment after Vercel wakes the API up from a pause.
  let dbWorks = true;
  try {
    await Listing.findOne().select('_id').lean();
  } catch {
    dbWorks = false;
  }

  res.json({
    status: 'ok',
    db: dbWorks ? 'connected' : 'disconnected',
    ai: aiEnabled() ? 'enabled' : 'disabled',
  });
});

// Searching
router.get('/search', storeLimiter, search); // live search across all stores
router.get('/suggest', suggest); // instant suggestions while typing
router.post('/ai/describe', aiLimiter, describe); // "describe it" -> search words

// One product
router.get('/items/:id', storeLimiter, getItem); // product + prices at other stores
router.get('/items/:id/advice', aiLimiter, getAdvice); // AI price advice

// Home page lists
router.get('/deals', getDeals); // current sales
router.get('/stores', getStores); // the stores we compare

// Shops and price check
router.get('/nearby', nearby); // real shops near a location
router.post('/price-check', storeLimiter, priceCheck); // "I'm about to buy this for Rs X"

export default router;
