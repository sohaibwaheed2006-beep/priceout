// Making and deleting accounts. Used by the account pages and by the admin's users page.
import { History } from '../models/History.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { WishlistItem } from '../models/WishlistItem.js';
import { hashPassword } from '../utils/password.js';
import { ApiError } from '../utils/validate.js';

export async function createAccount({ name, email, password, role = 'user', demo = false }) {
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists.');
  return User.create({ name, email, role, demo, passwordHash: await hashPassword(password) });
}

/** Deletes an account and everything we saved about this person. */
export async function deleteAccount(user) {
  await User.deleteOne({ _id: user._id });
  await Promise.all([
    History.deleteMany({ user: user._id }),
    WishlistItem.deleteMany({ user: user._id }),
    Report.deleteMany({ user: user._id }),
  ]);
}

/** Is there a real admin besides this account? The demo admin does not count. */
export async function hasOtherAdmin(user) {
  return Boolean(await User.exists({ _id: { $ne: user._id }, role: 'admin', demo: { $ne: true }, blocked: { $ne: true } }));
}
