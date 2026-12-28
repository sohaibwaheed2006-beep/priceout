// Every API endpoint and the controller function that answers it.
// All paths here start with /api (set in app.js).
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { describe, search, suggest } from '../controllers/searchController.js';
import { getAdvice, getDeals, getItem, getStores } from '../controllers/itemController.js';
import { nearby } from '../controllers/nearbyController.js';
import { priceCheck } from '../controllers/priceCheckController.js';
import {
  changePassword,
  deleteOwnAccount,
  demoAccount,
  login,
  logout,
  me,
  signup,
  updateName,
} from '../controllers/authController.js';
import { getHistory, removeAllHistory, removeHistoryEntry } from '../controllers/historyController.js';
import {
  activity,
  addUser,
  products,
  removeUser,
  stats,
  updateProduct,
  updateUser,
  users,
} from '../controllers/manageController.js';
import { getReports, sendReport, updateReport } from '../controllers/reportController.js';
import { getWishlist, removeProduct, saveProduct } from '../controllers/wishlistController.js';
import { loadUser, requireRole, requireUser } from '../middleware/auth.js';
import { aiEnabled } from '../services/gemini.js';
import { Listing } from '../models/Listing.js';

const router = Router();

// Stricter limits for routes that contact real store websites or the AI, and for logging in (per 10 minutes)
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

// Stops somebody from trying many passwords
const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  message: { error: { message: 'Too many tries. Please wait a few minutes.' } },
});

// Stops somebody from filling the database with reports, saved products or accounts
const saveLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  message: { error: { message: 'Too many changes. Please wait a few minutes.' } },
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

// Accounts (optional: everything below except the history also works without logging in)
router.post('/auth/signup', loginLimiter, signup);
router.post('/auth/login', loginLimiter, login);
router.post('/auth/demo', loginLimiter, demoAccount); // email and password of a demo account
router.post('/auth/password', loginLimiter, loadUser, requireUser, changePassword);
router.post('/auth/delete', loginLimiter, loadUser, requireUser, deleteOwnAccount);
router.post('/auth/logout', logout);
router.patch('/auth/me', loadUser, requireUser, updateName);
router.get('/auth/me', loadUser, me); // who is logged in?

// History of the logged-in user
router.get('/history', loadUser, requireUser, getHistory);
router.delete('/history', loadUser, requireUser, removeAllHistory);
router.delete('/history/:id', loadUser, requireUser, removeHistoryEntry);

// Wishlist of the logged-in user, and reporting a wrong product (:id is the product)
router.get('/wishlist', loadUser, requireUser, getWishlist);
router.put('/wishlist/:id', saveLimiter, loadUser, requireUser, saveProduct);
router.delete('/wishlist/:id', loadUser, requireUser, removeProduct);
router.post('/reports', saveLimiter, loadUser, requireUser, sendReport);

// Dashboard. requireRole stops everybody whose role is too low.
router.get('/manage/stats', loadUser, requireRole('manager'), stats);
router.get('/manage/products', loadUser, requireRole('manager'), products);
router.patch('/manage/products/:id', loadUser, requireRole('manager'), updateProduct);
router.get('/manage/reports', loadUser, requireRole('manager'), getReports);
router.patch('/manage/reports/:id', loadUser, requireRole('manager'), updateReport);
router.get('/manage/users', loadUser, requireRole('admin'), users);
router.post('/manage/users', saveLimiter, loadUser, requireRole('admin'), addUser);
router.patch('/manage/users/:id', loadUser, requireRole('admin'), updateUser);
router.delete('/manage/users/:id', loadUser, requireRole('admin'), removeUser);
router.get('/manage/activity', loadUser, requireRole('admin'), activity);

// Searching. loadUser finds out if somebody is logged in, so the search can be added to their history.
router.get('/search', storeLimiter, loadUser, search); // live search across all stores
router.get('/suggest', suggest); // instant suggestions while typing
router.post('/ai/describe', aiLimiter, describe); // "describe it" -> search words

// One product
router.get('/items/:id', storeLimiter, loadUser, getItem); // product + prices at other stores
router.get('/items/:id/advice', aiLimiter, getAdvice); // AI price advice

// Home page lists
router.get('/deals', getDeals); // current sales
router.get('/stores', getStores); // the stores we compare

// Shops and price check
router.get('/nearby', nearby); // real shops near a location
router.post('/price-check', storeLimiter, loadUser, priceCheck); // "I'm about to buy this for Rs X"

export default router;
