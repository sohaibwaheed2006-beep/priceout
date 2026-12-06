// Small date helpers. Prices are saved once per day, so we work with whole days (UTC).

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Midnight (UTC) of the given date, e.g. 5 Dec 14:30 -> 5 Dec 00:00
export function startOfDayUTC(date = new Date()) {
  const day = new Date(date);
  day.setUTCHours(0, 0, 0, 0);
  return day;
}

// Midnight (UTC) of `days` days ago, e.g. daysAgo(3)
export function daysAgo(days) {
  return new Date(startOfDayUTC().getTime() - days * ONE_DAY_MS);
}
