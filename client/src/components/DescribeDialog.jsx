// "Describe it" popup: the shopper writes what they want in English or Roman Urdu,
// the server (Gemini AI, or rules as backup) turns it into search words + category + budget,
// and we open the search page with those values.
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { XIcon } from './Icons.jsx';

const EXAMPLES = [
  'Black lawn suit for my mother under 5000',
  'Samsung phone with good camera under 60k',
  'mardon ke liye kala kurta',
  'Air fryer for a small family',
];

export function DescribeDialog({ open, onClose }) {
  const ref = useRef(null); // the HTML <dialog> element
  const id = useId();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Open or close the HTML <dialog> when the `open` prop changes
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) {
      setError('');
      dialog.showModal();
    } else if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (text.trim().length < 3) {
      setError('Tell us a little more about the product.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const found = await api.describe(text.trim());
      if (!found.query) throw new Error('We could not understand that. Try naming the product.');
      // Put the result in the search page address, e.g. /search?q=black+kurta&category=fashion&max=3000
      const params = new URLSearchParams({ q: found.query });
      if (found.category) params.set('category', found.category);
      if (found.maxPrice) params.set('max', String(found.maxPrice));
      if (found.minPrice) params.set('min', String(found.minPrice));
      onClose();
      navigate(`/search?${params}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby={`${id}-title`}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm dark:bg-slate-900 dark:text-slate-100"
    >
      <form onSubmit={submit} className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={`${id}-title`} className="text-lg font-semibold">Describe what you want</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Write it like you would tell a shopkeeper, in English or Roman Urdu. Include a budget if you have one.
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost -mt-1 -mr-2 p-2" aria-label="Close">
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <label htmlFor={`${id}-text`} className="sr-only">
          Description
        </label>
        <textarea
          id={`${id}-text`}
          rows={3}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. a warm black jacket for winter under 8000"
          className="input mt-5 resize-none text-base"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => setText(example)} className="chip text-xs">
              {example}
            </button>
          ))}
        </div>
        {error && (
          <p className="mt-3 text-sm text-rose-600" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Understanding…' : 'Find it'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
