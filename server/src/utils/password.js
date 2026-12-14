// Hashing passwords with scrypt, which is built into Node.js.
// A hash cannot be turned back into the password, so even we cannot read anyone's password.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const HASH_LENGTH = 64;

/** "secret123" -> "salt:hash". The salt is random, so two equal passwords get different hashes. */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scryptAsync(password, salt, HASH_LENGTH);
  return `${salt}:${hash.toString('hex')}`;
}

/** Hashes the typed password with the saved salt and compares the two hashes. */
export async function isPasswordCorrect(password, saved) {
  const [salt, savedHash] = saved.split(':');
  const hash = await scryptAsync(password, salt, HASH_LENGTH);
  // timingSafeEqual always takes the same time, so the time taken gives no hint about the hash
  return timingSafeEqual(hash, Buffer.from(savedHash, 'hex'));
}
