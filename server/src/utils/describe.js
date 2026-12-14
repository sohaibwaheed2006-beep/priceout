// Rule-based version of "Describe it", used when the Gemini AI is not available.
// "black samsung phone under 60k for my mother"
//   -> { query: 'black samsung phone', category: 'electronics', maxPrice: 60000, minPrice: null }
import { guessCategory, tokenize } from './matching.js';

/** Reads an amount written the Pakistani way: "5k" -> 5000, "1.5 lac" -> 150000, "60,000" -> 60000 */
export function parseAmount(text) {
  const match = String(text).toLowerCase().replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|thousand|lac|lakh|lacs|lakhs)?/);
  if (!match) return null;
  const number = Number(match[1]);
  const unit = match[2];
  if (unit === 'k' || unit === 'thousand') return Math.round(number * 1000);
  if (unit && unit.startsWith('la')) return Math.round(number * 100000); // lac / lakh
  return Math.round(number);
}

// "under 5000", "below Rs 60k", "budget of 1 lac" ...  (the amount is captured in group 1)
const MAX_PRICE_PATTERN =
  /(?:under|below|less than|within|upto|up to|max(?:imum)?|budget(?: of| is)?)\s*(?:rs\.?|pkr)?\s*([\d.,]+\s*(?:k|thousand|lac|lakh)?)/;
// "above 2000", "at least 10k" ...
const MIN_PRICE_PATTERN = /(?:above|over|more than|at least|min(?:imum)?)\s*(?:rs\.?|pkr)?\s*([\d.,]+\s*(?:k|thousand|lac|lakh)?)/;
// Any price phrase, so it can be removed from the product words
const ANY_PRICE_PHRASE =
  /(?:under|below|less than|within|upto|up to|above|over|more than|at least|budget(?: of| is)?|max(?:imum)?|min(?:imum)?)\s*(?:rs\.?|pkr)?\s*[\d.,]+\s*(?:k|thousand|lac|lakh)?/g;

export function parseDescription(text) {
  const lower = String(text || '').toLowerCase();

  // 1. Find the budget
  const maxMatch = lower.match(MAX_PRICE_PATTERN);
  const minMatch = lower.match(MIN_PRICE_PATTERN);
  const maxPrice = maxMatch ? parseAmount(maxMatch[1]) : null;
  const minPrice = minMatch ? parseAmount(minMatch[1]) : null;

  // 2. Remove the price phrases, "for my mother" / "for a small family" and "with good camera",
  //    because store titles do not contain them. The product words are kept.
  const cleaned = lower
    .replace(ANY_PRICE_PHRASE, ' ')
    .replace(/\bfor (?:my|a|the) (?:small |big |large )?\w+/g, ' ')
    .replace(/\bwith (?:a )?(?:good|nice|great|best|long|big) \w+/g, ' ');
  const words = tokenize(cleaned).filter((word) => !/^\d+$/.test(word) || word.length <= 3);

  return {
    query: words.slice(0, 8).join(' '),
    category: guessCategory(cleaned),
    maxPrice,
    minPrice,
  };
}
