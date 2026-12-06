// Unit tests for scrapers/robots.js (which pages our bot may visit).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPathAllowed, parseRobots, rulesForBot } from '../src/scrapers/robots.js';

const ROBOTS = `
User-agent: BadBot
Disallow: /

User-agent: *
Disallow: /checkout/
Disallow: /*?q=
Disallow: /search
Allow: /search/suggest.json
`;

const rules = rulesForBot(parseRobots(ROBOTS));

test('uses the * group when there is no group for our bot', () => {
  assert.equal(rules.length, 4);
  assert.ok(isPathAllowed(rules, '/products/shirt'));
});

test('blocks disallowed paths and wildcard patterns', () => {
  assert.equal(isPathAllowed(rules, '/checkout/step1'), false);
  assert.equal(isPathAllowed(rules, '/catalog?q=phone'), false);
  assert.equal(isPathAllowed(rules, '/search?q=x'), false);
});

test('the longest matching rule wins (Allow beats a shorter Disallow)', () => {
  assert.equal(isPathAllowed(rules, '/search/suggest.json?q=kurta'), true);
});

test('an empty Disallow allows everything', () => {
  const open = rulesForBot(parseRobots('User-agent: *\nDisallow:\n'));
  assert.ok(isPathAllowed(open, '/anything'));
});

test('a group for our own bot overrides the * group', () => {
  const own = rulesForBot(parseRobots('User-agent: *\nAllow: /\n\nUser-agent: PriceScoutBot\nDisallow: /\n'));
  assert.equal(isPathAllowed(own, '/'), false);
});
