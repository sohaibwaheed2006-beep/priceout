// A bar under the navbar for visitors who are not logged in:
// they can search and view everything, but nothing is saved for them.
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AlertIcon, XIcon } from './Icons.jsx';

// These pages already talk about logging in
const PAGES_WITHOUT_NOTICE = ['/login', '/signup', '/profile', '/history', '/wishlist'];

export function VisitorNotice() {
  const { user, ready } = useAuth();
  const { pathname, search } = useLocation();
  const [closed, setClosed] = useState(false); // comes back when the website is opened again

  if (!ready || user || closed) return null;
  if (PAGES_WITHOUT_NOTICE.includes(pathname) || pathname.startsWith('/dashboard')) return null;

  const cameFrom = { from: pathname + search }; // after logging in, return to this page
  return (
    <div className="border-b border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200" role="status">
      <div className="container-page flex items-center gap-3 py-2.5 text-sm">
        <AlertIcon className="h-5 w-5 shrink-0" />
        <p className="flex-1">
          <strong>You are not logged in.</strong> You can search and view, but your searches, products and price checks are
          not saved.{' '}
          <Link to="/login" state={cameFrom} className="font-semibold underline">
            Log in
          </Link>{' '}
          or{' '}
          <Link to="/signup" state={cameFrom} className="font-semibold underline">
            sign up
          </Link>
          .
        </p>
        <button type="button" onClick={() => setClosed(true)} aria-label="Close this message" className="rounded-lg p-1.5">
          <XIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
