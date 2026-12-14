// Unit tests for accounts: password hashing, input checks and reading the login cookie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, isPasswordCorrect } from '../src/utils/password.js';
import { requireEmail, requirePassword } from '../src/utils/validate.js';
import { readSessionToken } from '../src/middleware/auth.js';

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
  assert.equal(readSessionToken(request('theme=dark; pricescout_session=abc123; x=1')), 'abc123');
  assert.equal(readSessionToken(request('theme=dark')), null);
  assert.equal(readSessionToken(request(undefined)), null);
});
