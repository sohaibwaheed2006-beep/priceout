// The 14 real Pakistani online stores we compare, and how to search each one.
// Every store below was checked against its robots.txt, and politeFetch checks it again on every request.
import { politeFetch } from './http.js';
import { parseMagento, parseMegaPk, parseShopifySuggest } from './parsers.js';

// Shopping categories used everywhere in the app
export const CATEGORIES = ['electronics', 'fashion', 'grocery', 'beauty', 'home'];

// We keep at most this many results from one store per search
export const MAX_ITEMS_PER_STORE = 30;

// ---- Search functions, one per kind of website ----

// Shopify stores: public JSON search at /search/suggest.json
function shopifySearch(domain) {
  return async (query) => {
    const base = `https://${domain}/`;
    const url = `${base}search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=10`;
    const data = await politeFetch(url, { json: true });
    return parseShopifySuggest(data, base);
  };
}

// Magento stores: HTML search page at /catalogsearch/result/?q=
function magentoSearch(domain) {
  return async (query) => {
    const base = `https://${domain}/`;
    const html = await politeFetch(`${base}catalogsearch/result/?q=${encodeURIComponent(query)}`);
    return parseMagento(html, base);
  };
}

// Mega.pk: its robots.txt blocks "?q=", so we use its allowed address style /search/samsung+galaxy/
async function megaPkSearch(query) {
  const slug = query.trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '+');
  const html = await politeFetch(`https://www.mega.pk/search/${slug}/`);
  return parseMegaPk(html, 'https://www.mega.pk/');
}

// ---- The stores ----
// branchNames: words used to recognise this store's physical shops on OpenStreetMap
export const STORES = [
  {
    id: 'alfatah',
    name: 'Al-Fatah',
    website: 'https://alfatah.pk',
    categories: ['grocery', 'home', 'electronics', 'beauty', 'fashion'],
    branchNames: ['al-fatah', 'al fatah', 'alfatah'],
    search: shopifySearch('alfatah.pk'),
  },
  {
    id: 'ishopping',
    name: 'iShopping.pk',
    website: 'https://www.ishopping.pk',
    categories: ['electronics', 'home', 'beauty', 'fashion', 'grocery'],
    branchNames: [],
    search: magentoSearch('www.ishopping.pk'),
  },
  {
    id: 'shophive',
    name: 'Shophive',
    website: 'https://www.shophive.com',
    categories: ['electronics'],
    branchNames: ['shophive'],
    search: magentoSearch('www.shophive.com'),
  },
  {
    id: 'megapk',
    name: 'Mega.pk',
    website: 'https://www.mega.pk',
    categories: ['electronics', 'home'],
    branchNames: [],
    search: megaPkSearch,
  },
  {
    id: 'friendshome',
    name: 'Friends Home',
    website: 'https://www.friendshome.pk',
    categories: ['electronics', 'home'],
    branchNames: ['friends home'],
    search: shopifySearch('www.friendshome.pk'),
  },
  {
    id: 'gulahmed',
    name: 'Gul Ahmed',
    website: 'https://www.gulahmedshop.com',
    categories: ['fashion', 'home'],
    branchNames: ['gul ahmed', 'gulahmed', 'ideas'],
    search: shopifySearch('www.gulahmedshop.com'),
  },
  {
    id: 'junaidjamshed',
    name: 'J. (Junaid Jamshed)',
    website: 'https://www.junaidjamshed.com',
    categories: ['fashion', 'beauty'],
    branchNames: ['junaid jamshed', 'j.'],
    search: shopifySearch('www.junaidjamshed.com'),
  },
  {
    id: 'outfitters',
    name: 'Outfitters',
    website: 'https://outfitters.com.pk',
    categories: ['fashion'],
    branchNames: ['outfitters'],
    search: shopifySearch('outfitters.com.pk'),
  },
  {
    id: 'limelight',
    name: 'Limelight',
    website: 'https://www.limelight.pk',
    categories: ['fashion'],
    branchNames: ['limelight'],
    search: shopifySearch('www.limelight.pk'),
  },
  {
    id: 'bonanza',
    name: 'Bonanza Satrangi',
    website: 'https://www.bonanzasatrangi.com',
    categories: ['fashion'],
    branchNames: ['bonanza'],
    search: shopifySearch('www.bonanzasatrangi.com'),
  },
  {
    id: 'nishat',
    name: 'Nishat Linen',
    website: 'https://nishatlinen.com',
    categories: ['fashion', 'home'],
    branchNames: ['nishat'],
    search: shopifySearch('nishatlinen.com'),
  },
  {
    id: 'mariab',
    name: 'Maria B',
    website: 'https://www.mariab.pk',
    categories: ['fashion'],
    branchNames: ['maria b', 'maria.b'],
    search: shopifySearch('www.mariab.pk'),
  },
  {
    id: 'edenrobe',
    name: 'Edenrobe',
    website: 'https://www.edenrobe.com',
    categories: ['fashion'],
    branchNames: ['edenrobe'],
    search: shopifySearch('www.edenrobe.com'),
  },
  {
    id: 'saeedghani',
    name: 'Saeed Ghani',
    website: 'https://www.saeedghani.pk',
    categories: ['beauty'],
    branchNames: ['saeed ghani'],
    search: shopifySearch('www.saeedghani.pk'),
  },
];

/** The stores that sell a category (all stores when no category is given). */
export function storesFor(category) {
  if (!category) return STORES;
  return STORES.filter((store) => store.categories.includes(category));
}
