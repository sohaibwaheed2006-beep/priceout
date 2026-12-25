// Work behind the dashboard: statistics and products (manager), and user accounts (admin).
import { History } from '../models/History.js';
import { Listing } from '../models/Listing.js';
import { ListingPrice } from '../models/ListingPrice.js';
import { User } from '../models/User.js';
import { ApiError, escapeRegex } from '../utils/validate.js';
import { tokenize } from '../utils/matching.js';

const MAX_PRODUCTS = 30; // the dashboard shows at most 30 products at a time

/** The numbers at the top of the dashboard. */
export async function getStatistics() {
  // Promise.all runs the counts at the same time
  const [products, hiddenProducts, savedPrices, users] = await Promise.all([
    Listing.countDocuments(),
    Listing.countDocuments({ hidden: true }),
    ListingPrice.countDocuments(),
    User.countDocuments(),
  ]);
  return { products, hiddenProducts, savedPrices, users };
}

/** Products whose title has every search word. Without search words: the hidden products. */
export async function findProducts(search) {
  const words = tokenize(search).slice(0, 5);
  const filter =
    words.length > 0
      ? { $and: words.map((word) => ({ title: new RegExp(escapeRegex(word), 'i') })) }
      : { hidden: true };

  const listings = await Listing.find(filter).sort({ lastSeen: -1 }).limit(MAX_PRODUCTS).lean();
  return listings.map((listing) => ({
    id: String(listing._id),
    title: listing.title,
    storeName: listing.storeName,
    price: listing.price,
    hidden: Boolean(listing.hidden),
  }));
}

/**
 * Hides a wrong product from the website, or shows it again.
 * It is not deleted, because the next search would find it at the store and save it again.
 */
export async function setProductHidden(id, hidden) {
  const result = await Listing.updateOne({ _id: id }, { $set: { hidden } });
  if (result.matchedCount === 0) throw new ApiError(404, 'Product not found');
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
  const users = await User.find().select('name email role demo createdAt').sort({ createdAt: -1 });
  return users.map((user) => ({
    id: String(user._id),
    name: user.name,
    email: admin.demo && !user.demo ? maskEmail(user.email) : user.email,
    role: user.role,
    demo: user.demo,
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
  account.role = role;
  await account.save();
}

/** Deletes an account and its history. */
export async function deleteUser(admin, id) {
  const account = await findAccountToChange(admin, id);
  await account.deleteOne();
  await History.deleteMany({ user: id });
}
