// The popup where a logged-in user tells the managers what is wrong with a product.
import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { REPORT_REASONS } from '../utils/reports.js';
import { XIcon } from './Icons.jsx';

export function ReportDialog({ item, open, onClose, onSent }) {
  const ref = useRef(null); // the HTML <dialog> element
  const id = useId();
  const [reason, setReason] = useState('price');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Open or close the HTML <dialog> when the `open` prop changes
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.sendReport({ listingId: item.id, reason, comment });
      onSent();
      onClose();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby={`${id}-title`}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:bg-slate-900 dark:text-slate-100"
    >
      <form onSubmit={submit} className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="text-lg font-semibold">
              Report a problem
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.title}</p>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost -mt-1 -mr-2 p-2" aria-label="Close">
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <fieldset className="mt-5 space-y-1">
          <legend className="mb-2 text-sm font-medium">What is wrong?</legend>
          {REPORT_REASONS.map((r) => (
            <label key={r.id} className="flex items-center gap-3 rounded-lg py-1.5 text-sm">
              <input
                type="radio"
                name="reason"
                value={r.id}
                checked={reason === r.id}
                onChange={() => setReason(r.id)}
                className="h-4 w-4 accent-brand-600"
              />
              {r.label}
            </label>
          ))}
        </fieldset>

        <label htmlFor={`${id}-comment`} className="mt-4 block text-sm font-medium">
          Details {reason !== 'other' && <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>}
        </label>
        <textarea
          id={`${id}-comment`}
          rows={3}
          maxLength={300}
          required={reason === 'other'}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="For example: the shop sells it for Rs 95,000"
          className="input mt-1 resize-none"
        />
        {error && (
          <p className="mt-3 text-sm text-rose-600 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? 'Sending…' : 'Send report'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
