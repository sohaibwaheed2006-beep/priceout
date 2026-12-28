// Controllers for accounts: sign up, log in, log out, "who am I?", and changing or deleting your own account.
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { TOKEN_COOKIE } from '../middleware/auth.js';
import { createAccount, deleteAccount, hasOtherAdmin } from '../services/accountService.js';
import { prepareDemoAccount } from '../services/demoService.js';
import { ROLES } from '../utils/roles.js';
import { hashPassword, isPasswordCorrect } from '../utils/password.js';
import { TOKEN_DAYS, createToken } from '../utils/token.js';
import { ApiError, requireEmail, requirePassword, requireString } from '../utils/validate.js';

// Safe settings for the login cookie
const COOKIE_OPTIONS = {
  httpOnly: true, // JavaScript in the page cannot read it
  sameSite: 'lax', // other websites cannot send it with their requests
  secure: Boolean(process.env.VERCEL), // the live site sends it over https only
  path: '/',
};

// What the website is allowed to know about a user (never the password hash)
function toPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    demo: user.demo,
    createdAt: user.createdAt,
    passwordChangedAt: user.passwordChangedAt,
  };
}

// Makes the login token (JWT), puts it in the cookie and sends the user back
function logInAs(user, res, status) {
  const token = createToken(user);
  res.cookie(TOKEN_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: TOKEN_DAYS * 24 * 60 * 60 * 1000 });
  res.status(status).json({ user: toPublicUser(user) });
}

// POST /api/auth/signup   body: { name, email, password }
export async function signup(req, res) {
  const name = requireString(req.body?.name, 'name', { min: 2, max: 50 });
  const email = requireEmail(req.body?.email);
  const password = requirePassword(req.body?.password);

  const user = await createAccount({ name, email, password }); // always a normal user
  logInAs(user, res, 201); // a new user is logged in straight away
}

// POST /api/auth/login   body: { email, password }
export async function login(req, res) {
  const email = requireEmail(req.body?.email);
  const password = requirePassword(req.body?.password);

  const user = await User.findOne({ email });
  // The same message for both mistakes, so it does not say which one was wrong
  if (!user || !(await isPasswordCorrect(password, user.passwordHash))) {
    throw new ApiError(401, 'Wrong email or password.');
  }
  // Everybody knows the demo password, so these accounts must not work when the setting is off
  if (user.demo && !config.demoAccounts) throw new ApiError(403, 'Demo accounts are turned off.');
  if (user.blocked) throw new ApiError(403, 'This account is blocked. Please contact an admin.');
  logInAs(user, res, 200);
}

// POST /api/auth/demo   body: { role }   sends the email and password of a demo account.
// This does not log in: the login page puts them in the form, and the normal login checks them.
export async function demoAccount(req, res) {
  if (!config.demoAccounts) throw new ApiError(404, 'Demo accounts are turned off.');
  const role = req.body?.role;
  if (!ROLES.includes(role)) throw new ApiError(400, `"role" must be one of: ${ROLES.join(', ')}`);
  res.json(await prepareDemoAccount(role));
}

// POST /api/auth/password   body: { currentPassword, newPassword }   for every logged-in account
export async function changePassword(req, res) {
  const currentPassword = requirePassword(req.body?.currentPassword);
  const newPassword = requirePassword(req.body?.newPassword);

  // req.user has no password hash, so the full account is loaded here
  const user = await User.findById(req.user._id);
  if (!(await isPasswordCorrect(currentPassword, user.passwordHash))) {
    throw new ApiError(400, 'Your current password is wrong.');
  }
  if (newPassword === currentPassword) throw new ApiError(400, 'The new password must be different from the current one.');

  user.passwordHash = await hashPassword(newPassword);
  user.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000); // whole seconds, like the time in a token
  await user.save();
  logInAs(user, res, 200); // a new token, because the old ones are refused from now on
}

// PATCH /api/auth/me   body: { name }   changes your own name
export async function updateName(req, res) {
  req.user.name = requireString(req.body?.name, 'name', { min: 2, max: 50 });
  await req.user.save();
  res.json({ user: toPublicUser(req.user) });
}

// POST /api/auth/delete   body: { password }   deletes your own account and everything saved about you
export async function deleteOwnAccount(req, res) {
  const password = requirePassword(req.body?.password);
  const user = await User.findById(req.user._id);
  if (!(await isPasswordCorrect(password, user.passwordHash))) throw new ApiError(400, 'Your password is wrong.');
  if (user.role === 'admin' && !(await hasOtherAdmin(user))) {
    throw new ApiError(400, 'You are the only admin. Please make somebody else an admin first.');
  }
  await deleteAccount(user);
  res.clearCookie(TOKEN_COOKIE, COOKIE_OPTIONS);
  res.json({ user: null });
}

// POST /api/auth/logout   removes the token from the browser
export async function logout(req, res) {
  res.clearCookie(TOKEN_COOKIE, COOKIE_OPTIONS);
  res.json({ user: null });
}

// GET /api/auth/me   the logged-in user (null for a visitor), and if the login page shows the demo accounts
export async function me(req, res) {
  res.json({ user: req.user ? toPublicUser(req.user) : null, demoAccounts: config.demoAccounts });
}
