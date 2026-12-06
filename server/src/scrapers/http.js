// Downloads a store page politely:
//  1. only if the store's robots.txt allows it
//  2. at most one request every 2 seconds to the same website
//  3. with a time limit and an honest User-Agent
import { config } from '../config/env.js';
import { isAllowedByRobots } from './robots.js';

const MIN_GAP_MS = 2000;
const nextFreeTime = new Map(); // website -> time when we may send the next request

// Waits until it is this website's turn again
async function waitForTurn(host) {
  const now = Date.now();
  const myTime = Math.max(now, nextFreeTime.get(host) || 0);
  // Book the slot straight away, so requests made at the same moment queue up 2 seconds apart
  nextFreeTime.set(host, myTime + MIN_GAP_MS);
  if (myTime > now) {
    await new Promise((resolve) => setTimeout(resolve, myTime - now));
  }
}

/** Fetches a store page (HTML text, or JSON when json = true). Throws a readable error on failure. */
export async function politeFetch(url, { json = false, timeoutMs = 15000 } = {}) {
  const host = new URL(url).host;

  const allowed = await isAllowedByRobots(url);
  if (!allowed) throw new Error(`${host} does not allow this page in robots.txt`);

  await waitForTurn(host);

  let res;
  try {
    res = await fetch(url, {
      headers: {
        'User-Agent': config.scraperUserAgent,
        Accept: json ? 'application/json' : 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-PK,en;q=0.9',
      },
      signal: AbortSignal.timeout(timeoutMs), // stop waiting after timeoutMs
    });
  } catch (err) {
    if (err.name === 'TimeoutError') throw new Error(`${host} took too long to answer`);
    throw new Error(`${host} is unreachable`);
  }

  if (res.status === 429) throw new Error(`${host} asked us to slow down (429)`);
  if (!res.ok) throw new Error(`${host} answered with error ${res.status}`);
  return json ? res.json() : res.text();
}
