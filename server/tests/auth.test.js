// Unit tests for accounts: password hashing, input checks, login tokens (JWT) and roles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, isPasswordCorrect } from '../src/utils/password.js';
import { requireEmail, requirePassword } from '../src/utils/validate.js';
import jwt from 'jsonwebtoken';
import { getTokenFromCookie, requireRole } from '../src/middleware/auth.js';
import { config } from '../src/config/env.js';
import { hasRole } from '../src/utils/roles.js';
import { createToken, isTokenOutdated, readToken } from '../src/utils/token.js';

config.jwtSecret = 'secret-only-for-these-tests';

test('a password is saved as a hash and only the right password matches', async () => {
  const saved = await hashPassword('lawn-suit-2026');
  assert.equal(saved.includes('lawn-suit-2026'), false);
  assert.equal(await isPasswordCorrect('lawn-suit-2026', saved), true);
  assert.equal(await isPasswordCorrect('Lawn-suit-2026', saved), false);
});

test('the same password gets a different hash each time (random salt)', async () => {
  assert.notEqual(await hashPassword('same-password'), await hashPassword('same-password'));
});

test('emails are checked and saved in small letters', () => {
  assert.equal(requireEmail('  Ali@Example.COM '), 'ali@example.com');
  for (const bad of ['ali', 'ali@', 'ali@example', 'a b@example.com', '', undefined, { $gt: '' }]) {
    assert.throws(() => requireEmail(bad), { status: 400 });
  }
});

test('passwords need 8 to 100 characters and must be text', () => {
  assert.equal(requirePassword(' 8 chars '), ' 8 chars ');
  for (const bad of ['short', 'x'.repeat(101), undefined, 12345678, { $ne: null }]) {
    assert.throws(() => requirePassword(bad), { status: 400 });
  }
});

test('finds our token among the other cookies', () => {
  const request = (cookie) => ({ headers: { cookie } });
  assert.equal(getTokenFromCookie(request('theme=dark; pricescout_token=abc123; x=1')), 'abc123');
  assert.equal(getTokenFromCookie(request('theme=dark')), null);
  assert.equal(getTokenFromCookie(request(undefined)), null);
});

test('a login token gives back the id and role of the user', () => {
  const payload = readToken(createToken({ _id: 'abc', role: 'manager' }));
  assert.equal(payload.id, 'abc');
  assert.equal(payload.role, 'manager');
});

test('changed, unsigned, expired and foreign tokens are refused', () => {
  const [header, , signature] = createToken({ _id: 'abc', role: 'user' }).split('.');
  const adminPayload = Buffer.from(JSON.stringify({ id: 'abc', role: 'admin' })).toString('base64url');
  assert.equal(readToken(`${header}.${adminPayload}.${signature}`), null);
  assert.equal(readToken(jwt.sign({ id: 'abc' }, null, { algorithm: 'none' })), null);
  assert.equal(readToken(jwt.sign({ id: 'abc' }, config.jwtSecret, { expiresIn: -1 })), null);
  assert.equal(readToken(jwt.sign({ id: 'abc' }, 'another-secret')), null);
  assert.equal(readToken('not a token'), null);
});

test('tokens from before a password change are refused, newer ones are not', () => {
  const token = { iat: 1000 }; // made in second 1000
  assert.equal(isTokenOutdated(token, { passwordChangedAt: null }), false); // never changed
  assert.equal(isTokenOutdated(token, { passwordChangedAt: new Date(1001 * 1000) }), true);
  assert.equal(isTokenOutdated(token, { passwordChangedAt: new Date(1000 * 1000) }), false); // the new token itself
});

test('a higher role includes the lower roles, but not the other way around', () => {
  assert.equal(hasRole('admin', 'manager'), true);
  assert.equal(hasRole('manager', 'manager'), true);
  assert.equal(hasRole('user', 'manager'), false);
  assert.equal(hasRole('manager', 'admin'), false);
  assert.equal(hasRole(undefined, 'user'), false);
});

test('requireRole answers 401 to visitors and 403 when the role is too low', () => {
  const onlyAdmins = requireRole('admin');
  assert.throws(() => onlyAdmins({ user: null }), { status: 401 });
  assert.throws(() => onlyAdmins({ user: { role: 'manager' } }), { status: 403 });
  let passed = false;
  onlyAdmins({ user: { role: 'admin' } }, null, () => (passed = true));
  assert.equal(passed, true);
});
