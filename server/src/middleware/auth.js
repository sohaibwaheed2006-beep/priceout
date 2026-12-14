// Finds out who is making the request, using the login cookie.
import { findSessionUser } from '../services/sessionService.js';
import { ApiError } from '../utils/validate.js';

export const SESSION_COOKIE = 'pricescout_session';

/** Reads our token from the Cookie header, e.g. "theme=dark; pricescout_session=ab12..." */
export function readSessionToken(req) {
  const cookies = (req.headers.cookie || '').split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === SESSION_COOKIE) return value || null;
  }
  return null;
}

// Login is optional: req.user is the logged-in user, or null for a visitor. Nobody is stopped here.
export async function loadUser(req, res, next) {
  const token = readSessionToken(req);
  req.user = token ? await findSessionUser(token) : null;
  next();
}

// For pages that only make sense with an account (the history). Use it after loadUser.
export function requireUser(req, res, next) {
  if (!req.user) throw new ApiError(401, 'Please log in first.');
  next();
}
