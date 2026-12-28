// Text matching for product titles. Different stores write the same product differently,
// e.g. "Samsung Galaxy A57 12GB RAM 256GB" and "Samsung Galaxy A57 5G (12GB / 256GB)".
// These functions turn titles into clean words and compare them.

// Words that say nothing about which product it is
const STOPWORDS = new Set(
  (
    'a an and the of for with in on to by from at best new latest original genuine cheap cheapest buy online sale price prices ' +
    'pakistan pk rs pkr pta approved official warranty brand box pack item items product products deal deals offer ' +
    'i want need looking search show me some any good nice please under below above around less than within budget my our ' +
    'free delivery shipping cash'
  ).split(' ')
);

// General category words. Shoppers type them ("samsung phone"), but store titles often leave them out.
const GENERIC_WORDS = new Set(
  (
    'phone phones mobile mobiles smartphone smartphones cellphone cell laptop laptops notebook led ' +
    'device gadget gadgets clothes clothing dress dresses wear grocery groceries appliance appliances accessory accessories ' +
    'men mens women womens ladies girls boys kids gents unisex'
  ).split(' ')
);

// Words that mean "this is an accessory, not the product itself"
const ACCESSORY_WORDS = [
  'case', 'cover', 'protector', 'tempered', 'glass', 'charger', 'cable', 'adapter', 'pouch', 'strap', 'holder', 'stand',
  'sticker', 'mount', 'bracket', 'tripod', 'griddle', 'liner', 'glas.tr', // "GLAS.tR" is how Spigen writes glass
];

// Words that make a different version of a product ("iPhone 16" vs "iPhone 16 Pro Max")
const VARIANT_WORDS = new Set(['pro', 'max', 'plus', 'mini', 'ultra', 'lite', 'fe', 'neo', 'edge', 'fold', 'flip', 'prime', 'turbo']);

// Two titles with a similarity score at or above these values are the "same" or "similar" product
export const SAME_PRODUCT_THRESHOLD = 0.5;
export const SIMILAR_THRESHOLD = 0.25;

// PTA tax makes the same phone much more expensive. If only one title mentions PTA and
// the prices are more than 25% apart, we treat them as two different versions.
const PTA_PRICE_GAP = 1.25;

/** Lower-cases a title and writes units and spellings the same way for every store. */
export function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/t[\s-]?shirts?|tee shirts?/g, 'tshirt') // "T-Shirts" -> "tshirt"
    .replace(/\b(tvs|televisions?)\b/g, 'tv') // "Television" -> "tv"
    .replace(/(\d+)\s*(gb|tb|mb|mah|inch|inches|kg|ml|gm|g|ltr|l|w)\b/g, '$1$2') // "512 GB" -> "512gb"
    .replace(/(\d+)\s*["”]/g, '$1inch') // 55" -> "55inch"
    .replace(/[^a-z0-9.]+/g, ' ') // anything else becomes a space
    .replace(/\s\.|\.\s|^\.|\.$/g, ' ') // drop dots that are not inside a number
    .trim();
}

// "shirts" -> "shirt" (but keep words like "glass", and "plus", which is a phone version and not a plural)
function singular(word) {
  if (VARIANT_WORDS.has(word)) return word;
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/** Title -> list of meaningful words. "Black T-Shirts" -> ["black", "tshirt"] */
export function tokenize(text) {
  return normalizeText(text)
    .split(/\s+/)
    .filter((word) => word && !STOPWORDS.has(word))
    .map(singular);
}

/** The words of a search that a title must contain (general category words are left out). */
export function coreTokens(query) {
  return tokenize(query).filter((word) => !GENERIC_WORDS.has(word) && !GENERIC_WORDS.has(`${word}s`));
}

// "128gb", "1.5ltr", "5g" are sizes, not model names
function isUnitToken(word) {
  return /^\d+(\.\d+)?(gb|tb|mb|mah|inch|inches|kg|ml|gm|g|ltr|l|w)$/.test(word);
}

// A model word has a digit and is not a size: "a16", "s24", "16"
function isModelToken(word) {
  return /\d/.test(word) && !isUnitToken(word);
}

// The largest memory size in a title, in GB. This is the storage (RAM is the smaller number).
function maxStorageGb(words) {
  let largest = 0;
  for (const word of words) {
    const match = word.match(/^(\d+)(gb|tb)$/);
    if (!match) continue;
    const gb = match[2] === 'tb' ? Number(match[1]) * 1024 : Number(match[1]);
    if (gb > largest) largest = gb;
  }
  return largest;
}

/** PTA status of a phone title: 'pta', 'nonpta' or null when the title does not say. */
export function ptaStatus(title) {
  const text = String(title).toLowerCase();
  if (/non[\s-]?pta|without pta|pta not/.test(text)) return 'nonpta';
  if (/\bpta\b/.test(text)) return 'pta';
  return null;
}

// Is this a second-hand product? "iPhone 16 Pro Max (Approved Used)" -> true
function isUsed(title) {
  return /\b(used|refurbished|open box)\b/i.test(title);
}

/** Is this title an accessory (case, charger, cover...)? */
export function isAccessory(title) {
  // A "stand fan" or "bracket fan" is a fan, not a stand or a bracket
  const words = tokenize(String(title).toLowerCase().replace(/\b(stand|bracket) fan/g, 'fan'));
  if (ACCESSORY_WORDS.some((word) => words.includes(word))) return true;

  // "Infinix Hot 4 4000mAh Battery" is a battery, but "Fan with Battery" is a fan
  return words[words.length - 1] === 'battery' && !/\bwith\b/i.test(title);
}

/** Is this store result really about what the shopper searched for? */
export function isRelevant(title, query) {
  // Searching "iphone 16" should not return "iPhone 16 case" (unless the shopper asked for a case)
  if (!isAccessory(query) && isAccessory(title)) return false;

  // Only general words were typed (e.g. "mobile phone"): accept what the stores returned
  const required = coreTokens(query);
  if (required.length === 0) return true;

  // Every search word must be in the title, as a word or the start of a word ("galax" -> "galaxy")
  const words = tokenize(title);
  const joined = words.join(' ');
  return required.every((q) => {
    const asWord = words.some((w) => w === q || (q.length >= 3 && w.startsWith(q)));
    const insideText = q.length >= 4 && joined.includes(q);
    return asWord || insideText;
  });
}

// The version words of a title as one text: "iPhone 16 Pro Max" -> "max,pro", "iPhone 16" -> ""
function variantKey(words) {
  return [...words].filter((word) => VARIANT_WORDS.has(word)).sort().join();
}

// Checks that make two titles different products even if most words are the same
function isDifferentProduct(titleA, titleB, wordsA, wordsB) {
  // Different model numbers: "iPhone 16" vs "iPhone 15"
  const modelsA = [...wordsA].filter(isModelToken);
  const modelsB = [...wordsB].filter(isModelToken);
  if (modelsA.length && modelsB.length && !modelsA.some((m) => wordsB.has(m))) return true;

  // Different storage: 128GB vs 256GB
  const storageA = maxStorageGb(wordsA);
  const storageB = maxStorageGb(wordsB);
  if (storageA && storageB && storageA !== storageB) return true;

  // One is a phone, the other is a phone case
  if (isAccessory(titleA) !== isAccessory(titleB)) return true;

  // One is new, the other is second-hand
  if (isUsed(titleA) !== isUsed(titleB)) return true;

  // Different version words: "iPhone 16" vs "iPhone 16 Pro Max"
  if (variantKey(wordsA) !== variantKey(wordsB)) return true;

  // In Pakistan PTA-approved and non-PTA phones have very different prices
  const ptaA = ptaStatus(titleA);
  const ptaB = ptaStatus(titleB);
  if (ptaA && ptaB && ptaA !== ptaB) return true;

  return false;
}

/**
 * How likely two titles are the same product, from 0 (different) to 1 (identical words).
 * It is the share of words both titles have. Model words (with digits) count 3 times.
 */
export function similarity(titleA, titleB) {
  const wordsA = new Set(tokenize(titleA));
  const wordsB = new Set(tokenize(titleB));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  if (isDifferentProduct(titleA, titleB, wordsA, wordsB)) return 0;

  let shared = 0;
  let total = 0;
  for (const word of new Set([...wordsA, ...wordsB])) {
    const weight = isModelToken(word) ? 3 : 1;
    total += weight;
    if (wordsA.has(word) && wordsB.has(word)) shared += weight;
  }
  return shared / total;
}

/**
 * Do the prices show that two phones have a different PTA status, although only one title says so?
 * e.g. "Apple iPhone 16" for Rs 215,999 and "Apple iPhone 16 PTA Approved" for Rs 319,999.
 */
export function isPtaPriceGap(listingA, listingB) {
  const onlyOneSaysPta = Boolean(ptaStatus(listingA.title)) !== Boolean(ptaStatus(listingB.title));
  if (!onlyOneSaysPta) return false;
  const higher = Math.max(listingA.price, listingB.price);
  const lower = Math.min(listingA.price, listingB.price);
  return higher > lower * PTA_PRICE_GAP;
}

/**
 * Is this listing exactly the version the shopper typed? Used by the price check.
 * "iPhone 16" must not be judged with the prices of an "iPhone 16 Plus" or "iPhone 16 Pro Max".
 * Storage and PTA status are only compared when the shopper typed them.
 */
export function isSameVersion(title, query) {
  const titleWords = tokenize(title);
  const queryWords = tokenize(query);
  if (variantKey(titleWords) !== variantKey(queryWords)) return false;
  if (isUsed(title) !== isUsed(query)) return false;

  const wantedStorage = maxStorageGb(queryWords);
  if (wantedStorage && maxStorageGb(titleWords) !== wantedStorage) return false;

  const wantedPta = ptaStatus(query);
  if (wantedPta && ptaStatus(title) !== wantedPta) return false;

  return true;
}

/** A short search that finds this product at other stores: its first 6 meaningful words. */
export function searchQueryFromTitle(title) {
  return tokenize(title)
    .filter((word) => !/^\d+(-\d+)?$/.test(word) || word.length <= 3) // drop long code numbers like "3716"
    .slice(0, 6)
    .join(' ');
}

// Keywords used to guess the category of a search
const CATEGORY_KEYWORDS = {
  electronics:
    'iphone samsung galaxy infinix tecno xiaomi redmi oppo vivo realme nokia huawei honor oneplus pixel motorola laptop macbook ' +
    'hp dell lenovo asus acer tv led lcd monitor airpods earbuds headphone headphones speaker watch smartwatch tablet ipad camera ' +
    'gaming playstation ps5 xbox charger powerbank ssd usb router printer mobile phone smartphone',
  home:
    'ac inverter fridge refrigerator freezer washing machine microwave oven fryer blender juicer iron fan heater geyser vacuum ' +
    'kettle toaster dawlance haier orient pel gree kenwood bedsheet bed sheet cushion curtain towel cookware dinner set',
  fashion:
    'shirt tshirt kurta kurti shalwar kameez lawn suit unstitched stitched pret dupatta trouser jeans pant pants dress abaya jacket ' +
    'hoodie sweater sweatshirt shoes sneakers sandals chappal khussa scarf shawl polo frock waistcoat sherwani cap bag handbag',
  beauty:
    'face wash facewash shampoo conditioner soap cream lotion serum sunblock sunscreen perfume fragrance attar lipstick makeup ' +
    'foundation moisturizer moisturiser oil hair skin',
  grocery:
    'rice flour atta sugar tea chai milk oil cooking ghee daal dal lentil spices masala biscuit biscuits chips juice water drink coffee ' +
    'honey jam ketchup pasta noodles cereal butter cheese egg eggs chicken detergent surf diaper diapers',
};

/** Guesses the category from keywords. Returns null when unsure, so every store is searched. */
export function guessCategory(text) {
  const words = new Set(normalizeText(text).split(/\s+/));
  let best = null;
  let bestScore = 0;
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.split(' ').filter((k) => words.has(k)).length;
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }
  return best;
}
