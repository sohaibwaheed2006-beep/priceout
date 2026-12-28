// The "Save" and "Report a problem" buttons on the product page.
// Visitors who are not logged in go to the login page first.
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { FlagIcon, HeartIcon } from './Icons.jsx';
import { ReportDialog } from './ReportDialog.jsx';

export function ItemActions({ item, onWishlist, reported }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [saved, setSaved] = useState(onWishlist);
  const [reportSent, setReportSent] = useState(reported);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const goToLogin = () => navigate('/login', { state: { from: pathname } });

  const toggleSaved = async () => {
    if (!user) return goToLogin();
    setBusy(true);
    setError('');
    try {
      if (saved) await api.removeFromWishlist(item.id);
      else await api.addToWishlist(item.id);
      setSaved(!saved);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <>
      <button type="button" onClick={toggleSaved} disabled={busy} aria-pressed={saved} className="btn-secondary">
        <HeartIcon className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} />
        {saved ? 'Saved' : 'Save to wishlist'}
      </button>
      <button
        type="button"
        onClick={() => (user ? setDialogOpen(true) : goToLogin())}
        disabled={reportSent}
        className="btn-ghost"
      >
        <FlagIcon className="h-4 w-4" />
        {reportSent ? 'Reported, thank you' : 'Report a problem'}
      </button>
      {error && (
        <p className="w-full text-sm text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </p>
      )}
      <ReportDialog item={item} open={dialogOpen} onClose={() => setDialogOpen(false)} onSent={() => setReportSent(true)} />
    </>
  );
}
