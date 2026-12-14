// "Log in" page (/login) and "Create account" page (/signup).
// Both are the same form; signing up only has one more field (the name).
import { useId, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const title = isSignup ? 'Create account' : 'Log in';
  useDocumentTitle(title);

  const id = useId();
  const { user, ready, login, signup } = useAuth();
  const { state } = useLocation(); // state.from = the page the shopper came from
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Logged in (just now or before): go back to the page they came from
  if (user) return <Navigate to={state?.from || '/'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isSignup) await signup({ name, email, password });
      else await login({ email, password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="container-page py-12">
      <div className="card mx-auto max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          An account is optional. It saves the history of your searches, products and price checks.
        </p>

        {/* The browser checks required, type="email" and minLength before submitting; the server checks again */}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {isSignup && (
            <div>
              <label htmlFor={`${id}-name`} className="block text-sm font-medium">
                Name
              </label>
              <input
                id={`${id}-name`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                minLength={2}
                maxLength={50}
                className="input mt-1"
              />
            </div>
          )}
          <div>
            <label htmlFor={`${id}-email`} className="block text-sm font-medium">
              Email
            </label>
            <input
              id={`${id}-email`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              maxLength={100}
              className="input mt-1"
            />
          </div>
          <div>
            <label htmlFor={`${id}-password`} className="block text-sm font-medium">
              Password
            </label>
            <input
              id={`${id}-password`}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={8}
              maxLength={100}
              aria-describedby={isSignup ? `${id}-hint` : undefined}
              className="input mt-1"
            />
            {isSignup && (
              <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                At least 8 characters. Please remember it, because it cannot be reset.
              </p>
            )}
          </div>
          {error && (
            <p className="text-sm text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || !ready} className="btn-primary w-full">
            {busy ? 'Please wait…' : title}
          </button>
        </form>

        {/* Keep state, so the shopper still returns to the right page after changing form */}
        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          {isSignup ? 'Already have an account?' : 'New here?'}{' '}
          <Link
            to={isSignup ? '/login' : '/signup'}
            state={state}
            className="font-semibold text-brand-700 underline dark:text-brand-300"
          >
            {isSignup ? 'Log in' : 'Create account'}
          </Link>
        </p>
      </div>
    </div>
  );
}
