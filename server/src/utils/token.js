// Login tokens (JWT = JSON Web Token).
// The token holds the user's id and role, and is signed with our secret key (JWT_SECRET).
// Everybody can read a token, but nobody can change it without the key, because then the signature is wrong.
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const TOKEN_DAYS = 7; // after this many days people have to log in again

/** Makes the signed token at login. */
export function createToken(user) {
  const payload = { id: String(user._id), role: user.role };
  return jwt.sign(payload, config.jwtSecret, { algorithm: 'HS256', expiresIn: `${TOKEN_DAYS}d` });
}

/** Checks the signature and the expiry date. Returns { id, role }, or null when the token is not valid. */
export function readToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null; // changed by somebody, too old, or not a token at all
  }
}
