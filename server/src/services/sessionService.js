// Login sessions: start one at login, find the user of a request, and end it at logout.
import { createHash, randomBytes } from 'node:crypto';
import { Session } from '../models/Session.js';

export const SESSION_DAYS = 30;

// Only the hash of the token is kept in the database
function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

/** Saves a new session and returns its secret token (which goes into the cookie). */
export async function startSession(userId) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await Session.create({ tokenHash: hashToken(token), user: userId, expiresAt });
  return token;
}

/** The user this token belongs to, or null when the session is unknown or too old. */
export async function findSessionUser(token) {
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } })
    .populate('user', 'name email') // never loads the password hash
    .lean();
  return session ? session.user : null;
}

export async function endSession(token) {
  await Session.deleteOne({ tokenHash: hashToken(token) });
}
