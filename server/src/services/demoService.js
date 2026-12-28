// Demo accounts: one for each role, so a teacher can try the roles.
// They only work when DEMO_ACCOUNTS=true in the settings (see config/env.js).
import { User } from '../models/User.js';
import { hashPassword } from '../utils/password.js';

const DEMO_NAMES = { user: 'Demo User', manager: 'Demo Manager', admin: 'Demo Admin' };

// Not a secret: the login page fills it in for everybody. Real accounts never use it.
const DEMO_PASSWORD = 'demo-pass-2026';

/** Makes the demo account of a role ready, and returns the email and password to log in with. */
export async function prepareDemoAccount(role) {
  const email = `${role}@example.com`;

  // demo: true is part of the search, so this can never change somebody's real account
  const account = (await User.findOne({ email, demo: true })) || new User({ email, demo: true });
  account.name = DEMO_NAMES[role];
  account.role = role; // in case the demo admin changed it
  account.passwordHash = await hashPassword(DEMO_PASSWORD); // in case somebody changed the password
  account.passwordChangedAt = null;
  // The demo admin must always work, because it is the one who can unblock the other demo accounts
  if (role === 'admin') account.blocked = false;
  await account.save();

  return { email, password: DEMO_PASSWORD };
}
