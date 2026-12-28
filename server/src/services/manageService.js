// Work behind the dashboard: statistics and products (manager), and user accounts (admin).
import { Listing } from '../models/Listing.js';
import { ListingPrice } from '../models/ListingPrice.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { STORES } from '../scrapers/stores.js';
import { hasRole } from '../utils/roles.js';
import { ApiError, escapeRegex } from '../utils/validate.js';
import { createAccount, deleteAccount } from './accountService.js';
import { logActivity } from './activityService.js';

const PRODUCTS_PER_PAGE = 20;

/** The numbers on the overview page. Admins also get the number of accounts. */
export async function getStatistics(user) {
  // Promise.all runs the counts at the same time
  const [products, hiddenProducts, outOfStock, savedPrices, openReports, storeCounts] = await Promise.all([
    Listing.countDocuments(),
    Listing.countDocuments({ hidden: true }),
    Listing.countDocuments({ inStock: false }),
    ListingPrice.countDocuments(),
    Report.countDocuments({ status: 'open' }),
    // $group counts the products of each store and finds the last time we read a price there
    Listing.aggregate([{ $group: { _id: '$store', products: { $sum: 1 }, lastSeen: { $max: '$lastSeen' } } }]),
  ]);

  // Every store is in the list, also one without products: then its scraper may have a problem
  const stores = STORES.map((store) => {
    const count = storeCounts.find((c) => c._id === store.id);
    return {
      id: store.id,
      name: store.name,
      products: count ? count.products : 0,
      lastSeen: count ? count.lastSeen : null,
    };
  });
  stores.sort((a, b) => b.products - a.products); // most products first

  const statistics = { products, hiddenProducts, outOfStock, savedPrices, openReports, stores };
  if (hasRole(user.role, 'admin')) statistics.accounts = await countAccounts();
  return statistics;
}

/** How many accounts have each role: { user: 12, manager: 2, admin: 1 } */
async function countAccounts() {
  const [total, manager, admin] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'manager' }),
    User.countDocuments({ role: 'admin' }),
  ]);
  // Everybody else is a normal user, also accounts from before we had roles (they have no role saved)
  return { user: total - manager - admin, manager, admin };
}

// What each choice of the status filter means in the database
export const PRODUCT_STATUS = {
  all: {},
  visible: { hidden: { $ne: true } },
  hidden: { hidden: true },
  outofstock: { inStock: false },
};

/** Turns the filters of the products page into a MongoDB filter. */
export function buildProductFilter({ search = '', status = 'all', store = '' }) {
  const filter = { ...PRODUCT_STATUS[status] };
  if (store) filter.store = store;

  // The title must have every word that was typed, in any order
  const words = search.split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length > 0) filter.$and = words.map((word) => ({ title: new RegExp(escapeRegex(word), 'i') }));
  return filter;
}

/** One page of the saved products, newest prices first. */
export async function findProducts({ search, status, store, page }) {
  const filter = buildProductFilter({ search, status, store });
  const total = await Listing.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE));
  const currentPage = Math.min(page, pages); // hiding products can make the last page disappear

  const listings = await Listing.find(filter)
    .sort({ lastSeen: -1, _id: 1 })
    .skip((currentPage - 1) * PRODUCTS_PER_PAGE)
    .limit(PRODUCTS_PER_PAGE)
    .lean();

  const results = listings.map((listing) => ({
    id: String(listing._id),
    title: listing.title,
    image: listing.image,
    category: listing.category,
    storeName: listing.storeName,
    price: listing.price,
    inStock: listing.inStock,
    hidden: Boolean(listing.hidden),
    lastSeen: listing.lastSeen,
  }));
  return { results, total, page: currentPage, pages };
}

/**
 * Hides a wrong product from the website, or shows it again.
 * It is not deleted, because the next search would find it at the store and save it again.
 */
export async function setProductHidden(manager, id, hidden) {
  const before = await Listing.findByIdAndUpdate(id, { $set: { hidden } }).lean(); // the product before the change
  if (!before) throw new ApiError(404, 'Product not found');
  if (hidden) {
    // The product is gone from the website, so the open reports about it are done
    await Report.updateMany(
      { listing: id, status: 'open' },
      { $set: { status: 'accepted', handledBy: manager.name, handledAt: new Date() } }
    );
  }
  if (Boolean(before.hidden) === hidden) return; // nothing changed
  await logActivity(manager, `${hidden ? 'Hid the product' : 'Showed the product again:'} "${before.title}" (${before.storeName})`);
}

// "ali@gmail.com" -> "a***@gmail.com"
function maskEmail(email) {
  return `${email[0]}***${email.slice(email.indexOf('@'))}`;
}

/**
 * All accounts, newest first (never with the password hash).
 * Anybody can open the demo admin, so it does not see the full email addresses of real people.
 */
export async function listUsers(admin) {
  const users = await User.find().select('name email role demo blocked createdAt').sort({ createdAt: -1 });
  return users.map((user) => ({
    id: String(user._id),
    name: user.name,
    email: admin.demo && !user.demo ? maskEmail(user.email) : user.email,
    role: user.role,
    demo: user.demo,
    blocked: user.blocked,
    createdAt: user.createdAt,
  }));
}

/** The account an admin wants to change. Stops changes that are not allowed. */
async function findAccountToChange(admin, id) {
  // Admins cannot change themselves, so nobody removes the last admin by mistake
  if (admin._id.equals(id)) throw new ApiError(400, 'You cannot change or delete your own account here.');

  const account = await User.findById(id);
  if (!account) throw new ApiError(404, 'User not found');
  if (admin.demo && !account.demo) throw new ApiError(403, 'The demo admin can only change demo accounts.');
  return account;
}

export async function setUserRole(admin, id, role) {
  const account = await findAccountToChange(admin, id);
  const oldRole = account.role;
  if (oldRole === role) return; // nothing changed
  account.role = role;
  await account.save();
  await logActivity(admin, `Changed the role of ${account.name} from ${oldRole} to ${role}`);
}

/** A blocked account cannot log in. If it is logged in now, it is logged out at once. */
export async function setUserBlocked(admin, id, blocked) {
  const account = await findAccountToChange(admin, id);
  if (account.blocked === blocked) return; // nothing changed
  account.blocked = blocked;
  await account.save();
  await logActivity(admin, `${blocked ? 'Blocked' : 'Unblocked'} the account of ${account.name}`);
}

/** Makes an account with a chosen role. */
export async function createUser(admin, details) {
  // Anybody can open the demo admin, so it can only make more demo accounts, never a real admin
  const account = await createAccount({ ...details, demo: Boolean(admin.demo) });
  await logActivity(admin, `Created the account of ${account.name} (${account.role})`);
}

/** Deletes an account and everything we saved about this person. */
export async function deleteUser(admin, id) {
  const account = await findAccountToChange(admin, id);
  await deleteAccount(account);
  await logActivity(admin, `Deleted the account of ${account.name} (${account.role})`);
}
