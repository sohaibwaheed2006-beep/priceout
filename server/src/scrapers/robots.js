// robots.txt support. Every website can publish /robots.txt saying which pages bots may visit.
// We read it before every request and never fetch a page it disallows.
//
// Example robots.txt:
//   User-agent: *
//   Disallow: /checkout/
//   Allow: /search/suggest.json
import { config } from '../config/env.js';

const OUR_BOT_NAME = 'pricescoutbot';
const KEEP_RULES_MS = 12 * 60 * 60 * 1000; // re-read robots.txt every 12 hours
const KEEP_FAILURE_MS = 10 * 60 * 1000; // if it could not be read, try again after 10 minutes
const savedRules = new Map(); // website -> { rules, expires }

/**
 * Turns robots.txt text into groups:
 * [{ agents: ['*'], rules: [{ allow: false, pattern: '/checkout/' }, ...] }, ...]
 */
export function parseRobots(text) {
  const groups = [];
  let current = null;
  let lastLineWasAgent = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim(); // remove comments
    const colon = line.indexOf(':');
    if (!line || colon === -1) continue;

    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();

    if (key === 'user-agent') {
      // Several "User-agent" lines in a row share one group of rules
      if (!current || !lastLineWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastLineWasAgent = true;
    } else {
      lastLineWasAgent = false;
      if (current && (key === 'allow' || key === 'disallow') && value) {
        current.rules.push({ allow: key === 'allow', pattern: value });
      }
    }
  }
  return groups;
}

/** The rules for our bot: its own group if the site has one, otherwise the "*" (everyone) group. */
export function rulesForBot(groups, botName = OUR_BOT_NAME) {
  let chosen = groups.filter((g) => g.agents.includes(botName));
  if (chosen.length === 0) chosen = groups.filter((g) => g.agents.includes('*'));
  return chosen.flatMap((g) => g.rules);
}

// A robots.txt pattern as a regular expression: "*" means "anything", "$" at the end means "ends here"
function patternToRegex(pattern) {
  const endsHere = pattern.endsWith('$');
  const withoutDollar = endsHere ? pattern.slice(0, -1) : pattern;
  const body = withoutDollar
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')) // treat other symbols as plain text
    .join('.*');
  return new RegExp(`^${body}${endsHere ? '$' : ''}`);
}

/**
 * May we visit this path? The longest matching rule wins; on a tie, Allow wins.
 * If no rule matches, the page is allowed.
 */
export function isPathAllowed(rules, pathAndQuery) {
  let best = null;
  for (const rule of rules) {
    if (!patternToRegex(rule.pattern).test(pathAndQuery)) continue;
    const isLonger = !best || rule.pattern.length > best.pattern.length;
    const isTieAndAllow = best && rule.pattern.length === best.pattern.length && rule.allow;
    if (isLonger || isTieAndAllow) best = rule;
  }
  return !best || best.allow;
}

// Downloads (or reuses) the rules of one website
async function loadRules(origin) {
  const saved = savedRules.get(origin);
  if (saved && saved.expires > Date.now()) return saved.rules;

  let rules;
  let keepFor = KEEP_RULES_MS;
  try {
    const res = await fetch(`${origin}/robots.txt`, {
      headers: { 'User-Agent': config.scraperUserAgent },
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      rules = rulesForBot(parseRobots(await res.text()));
    } else if (res.status >= 400 && res.status < 500) {
      rules = []; // the site has no robots.txt -> everything is allowed
    } else {
      throw new Error(`robots.txt answered ${res.status}`);
    }
  } catch {
    // Could not read the rules: to be safe, treat the whole site as disallowed for a while
    rules = [{ allow: false, pattern: '/' }];
    keepFor = KEEP_FAILURE_MS;
  }

  savedRules.set(origin, { rules, expires: Date.now() + keepFor });
  return rules;
}

/** Is this full URL allowed by its website's robots.txt? */
export async function isAllowedByRobots(url) {
  const { origin, pathname, search } = new URL(url);
  const rules = await loadRules(origin);
  return isPathAllowed(rules, pathname + search);
}
