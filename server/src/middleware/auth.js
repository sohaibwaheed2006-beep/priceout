// Finds out who is making the request (authentication) and what they may do (roles).
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { hasRole } from '../utils/roles.js';
import { isTokenOutdated, readToken } from '../utils/token.js';
import { ApiError } from '../utils/validate.js';

export const TOKEN_COOKIE = 'pricescout_token';

/** Reads our token from the Cookie header, e.g. "theme=dark; pricescout_token=eyJh..." */
export function getTokenFromCookie(req) {
  const cookies = (req.headers.cookie || '').split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === TOKEN_COOKIE) return value || null;
  }
  return null;
}

// Login is optional: req.user is the logged-in user, or null for a visitor. Nobody is stopped here.
export async function loadUser(req, res, next) {
  req.user = null;
  const token = getTokenFromCookie(req);
  const payload = token ? readToken(token) : null; // checks the JWT signature
  if (payload) {
    // The role is read from the database, not from the token. So when an admin changes a role
    // or blocks or deletes an account, it works at once and not only after the old token expires.
    const user = await User.findById(payload.id).select(
      'name email role demo blocked createdAt passwordChangedAt'
    );
    const demoIsOff = user?.demo && !config.demoAccounts;
    if (user && !user.blocked && !demoIsOff && !isTokenOutdated(payload, user)) req.user = user;
  }
  next();
}

// For pages that only make sense with an account (the history). Use it after loadUser.
export function requireUser(req, res, next) {
  if (!req.user) throw new ApiError(401, 'Please log in first.');
  next();
}

// For pages that need a role. Example: requireRole('manager') lets managers and admins in.
// 401 = we do not know who you are, 403 = we know who you are, but your role is too low.
export function requireRole(neededRole) {
  return (req, res, next) => {
    if (!req.user) throw new ApiError(401, 'Please log in first.');
    if (!hasRole(req.user.role, neededRole)) {
      throw new ApiError(403, 'Your role is not allowed to do this.');
    }
    next();
  };
}
