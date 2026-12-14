// Controllers for accounts: sign up, log in, log out, and "who am I?".
import { User } from '../models/User.js';
import { SESSION_COOKIE, readSessionToken } from '../middleware/auth.js';
import { SESSION_DAYS, endSession, startSession } from '../services/sessionService.js';
import { hashPassword, isPasswordCorrect } from '../utils/password.js';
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
  return { id: String(user._id), name: user.name, email: user.email };
}

// Starts a session, puts its token in the cookie and sends the user back
async function logInAs(user, res, status) {
  const token = await startSession(user._id);
  res.cookie(SESSION_COOKIE, token, { ...COOKIE_OPTIONS, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 });
  res.status(status).json({ user: toPublicUser(user) });
}

// POST /api/auth/signup   body: { name, email, password }
export async function signup(req, res) {
  const name = requireString(req.body?.name, 'name', { min: 2, max: 50 });
  const email = requireEmail(req.body?.email);
  const password = requirePassword(req.body?.password);

  if (await User.exists({ email })) {
    throw new ApiError(409, 'An account with this email already exists. Please log in.');
  }
  const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
  await logInAs(user, res, 201); // a new user is logged in straight away
}

// POST /api/auth/login   body: { email, password }
export async function login(req, res) {
  const email = requireEmail(req.body?.email);
  const password = requirePassword(req.body?.password);

  const user = await User.findOne({ email }).lean();
  // The same message for both mistakes, so it does not say which one was wrong
  if (!user || !(await isPasswordCorrect(password, user.passwordHash))) {
    throw new ApiError(401, 'Wrong email or password.');
  }
  await logInAs(user, res, 200);
}

// POST /api/auth/logout
export async function logout(req, res) {
  const token = readSessionToken(req);
  if (token) await endSession(token);
  res.clearCookie(SESSION_COOKIE, COOKIE_OPTIONS);
  res.json({ user: null });
}

// GET /api/auth/me   the logged-in user, or null for a visitor
export async function me(req, res) {
  res.json({ user: req.user ? toPublicUser(req.user) : null });
}
