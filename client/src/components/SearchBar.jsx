// The search box with suggestions.
// While typing, suggestions come from products already saved in MongoDB (instant).
// Pressing Enter (or "Compare") opens the search page, which asks every real store.
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { formatPrice } from '../utils/format.js';
import { ProductImage } from './ProductImage.jsx';
import { SearchIcon } from './Icons.jsx';

const MIN_CHARS = 2;

export function SearchBar({ size = 'md', initialQuery = '', autoFocus = false, className = '' }) {
  const navigate = useNavigate();
  const listId = useId(); // unique id, links the input to its suggestion list (for screen readers)
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false); // is the suggestion box open?
  const [active, setActive] = useState(-1); // suggestion chosen with the arrow keys (-1 = none)

  // When the page gives a new search text (e.g. after navigating), show it in the box
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Load suggestions 250 ms after the shopper stops typing (not on every key press)
  const text = query.trim();
  useEffect(() => {
    if (text.length < MIN_CHARS) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api
        .suggest(text, { signal: controller.signal })
        .then((data) => {
          setSuggestions(data.results);
          setActive(-1);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setSuggestions([]);
        });
    }, 250);
    // Typing again cancels the timer and any request still running
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  // Close the suggestion box when the shopper clicks somewhere else on the page
  useEffect(() => {
    const onPointerDown = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  // Open one saved product
  const goToItem = (item) => {
    setOpen(false);
    setQuery('');
    navigate(`/item/${item.id}`);
  };

  // Search all stores for the typed text
  const goToResults = () => {
    if (text.length < MIN_CHARS) return;
    setOpen(false);
    inputRef.current?.blur(); // closes the keyboard on phones, so the results can be seen
    navigate(`/search?q=${encodeURIComponent(text)}`);
  };

  const submit = (e) => {
    e.preventDefault();
    if (open && active >= 0 && suggestions[active]) goToItem(suggestions[active]);
    else goToResults();
  };

  // Arrow keys move through the suggestions, Escape closes them
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' && suggestions.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && suggestions.length) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  const showList = open && text.length >= MIN_CHARS;
  const large = size === 'lg';

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <form role="search" onSubmit={submit}>
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search for a product
        </label>
        <div className="relative">
          <SearchIcon
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400 ${large ? 'left-5 h-6 w-6' : 'left-3.5 h-5 w-5'}`}
          />
          <input
            ref={inputRef}
            id={`${listId}-input`}
            type="search"
            value={query}
            autoFocus={autoFocus}
            autoComplete="off"
            placeholder={large ? 'Search iPhone 16, lawn suit, air fryer…' : 'Search any product…'}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-opt-${active}` : undefined}
            className={
              large
                ? 'w-full rounded-2xl border border-slate-200 bg-white py-4 pr-32 pl-14 text-base shadow-xl shadow-brand-900/5 transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none sm:text-lg dark:border-slate-700 dark:bg-slate-900'
                : 'input pr-24 pl-11'
            }
          />
          <button
            type="submit"
            className={`btn-primary absolute top-1/2 -translate-y-1/2 ${large ? 'right-2 px-5 py-3' : 'right-1 rounded-lg px-3 py-1.5 text-sm'}`}
          >
            Compare
          </button>
        </div>
      </form>

      {showList && (
        <div className="card absolute inset-x-0 top-full z-40 mt-2 overflow-hidden p-1.5 shadow-xl">
          {suggestions.length > 0 && (
            <ul id={listId} role="listbox" aria-label="Saved products">
              {suggestions.map((item, i) => (
                <li
                  key={item.id}
                  id={`${listId}-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => goToItem(item)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${
                    i === active ? 'bg-brand-50 dark:bg-brand-500/10' : ''
                  }`}
                >
                  <ProductImage src={item.image} category={item.category} name={item.title} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.storeName}</p>
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap tabular-nums">{formatPrice(item.price)}</p>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={goToResults}
            className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-brand-700 hover:bg-slate-50 dark:text-brand-300 dark:hover:bg-slate-800"
          >
            Compare “{text}” across all stores →
          </button>
        </div>
      )}
    </div>
  );
}
