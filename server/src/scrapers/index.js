// Asks all the stores at the same time and collects their answers.
// If one store fails or is slow, the others still work: its error is reported in `statuses`.
import { MAX_ITEMS_PER_STORE, storesFor } from './stores.js';

const STORE_TIME_LIMIT_MS = 20000;

// Runs a store search, but gives up after 20 seconds
function searchWithTimeLimit(store, query) {
  const timeout = new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error(`${store.name} took too long`)), STORE_TIME_LIMIT_MS);
  });
  return Promise.race([store.search(query), timeout]);
}

/**
 * Returns { items, statuses }
 *  items:    every product found, with the store's id and name added
 *  statuses: one line per store: did it answer, and how many items
 */
export async function searchStores(query, category) {
  const stores = storesFor(category);

  // Promise.allSettled waits for every store, even when some of them fail
  const answers = await Promise.allSettled(stores.map((store) => searchWithTimeLimit(store, query)));

  const items = [];
  const statuses = [];
  for (let i = 0; i < stores.length; i++) {
    const store = stores[i];
    const answer = answers[i];

    if (answer.status === 'rejected') {
      statuses.push({ store: store.id, storeName: store.name, ok: false, count: 0, error: answer.reason?.message });
      continue;
    }

    const found = answer.value.slice(0, MAX_ITEMS_PER_STORE);
    for (const item of found) {
      items.push({ ...item, store: store.id, storeName: store.name });
    }
    statuses.push({ store: store.id, storeName: store.name, ok: true, count: found.length });
  }

  return { items, statuses };
}
