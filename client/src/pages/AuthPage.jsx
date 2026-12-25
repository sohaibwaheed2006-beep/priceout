// "Log in" page (/login) and "Create account" page (/signup).
// Both are the same form; signing up only has one more field (the name).
// On a computer there is a coloured panel next to the form that says what an account is for.
import { useId, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { ROLES, hasRole } from '../utils/roles.js';
import {
  AlertIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  LogoMark,
  MailIcon,
  ScaleIcon,
  SearchIcon,
  TagIcon,
  UserIcon,
} from '../components/Icons.jsx';

const DEMO_LABELS = { user: 'User', manager: 'Manager', admin: 'Admin' };

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const title = isSignup ? 'Create account' : 'Log in';
  useDocumentTitle(title);

  const { user, ready, demoAccounts, login, signup } = useAuth();
  const { state } = useLocation(); // state.from = the page the shopper came from
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Logged in (just now or before): go back to the page they came from.
  // From the home page, managers and admins go to their dashboard.
  if (user) {
    const start = hasRole(user.role, 'manager') ? '/dashboard' : '/';
    const cameFrom = state?.from;
    return <Navigate to={cameFrom && cameFrom !== '/' ? cameFrom : start} replace />;
  }

  // Runs a request and shows the message if it fails
  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  const submit = (e) => {
    e.preventDefault();
    run(() => (isSignup ? signup({ name, email, password }) : login({ email, password })));
  };

  // Puts the email and password of a demo account in the form. The person then presses "Log in".
  const fillDemo = (role) =>
    run(async () => {
      const account = await api.demoAccount(role);
      setEmail(account.email);
      setPassword(account.password);
    });

  return (
    <div className="container-page py-8 sm:py-14">
      <div className="card mx-auto grid max-w-4xl overflow-hidden shadow-xl md:grid-cols-2">
        <InfoPanel />

        <div className="p-6 sm:p-10">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isSignup ? 'It only takes a name, an email and a password.' : 'Log in to your account to continue.'}
          </p>

          {/* The two tabs change between the forms. state keeps the page to return to. */}
          <nav aria-label="Account" className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <Tab to="/login" state={state} active={!isSignup}>
              Log in
            </Tab>
            <Tab to="/signup" state={state} active={isSignup}>
              Sign up
            </Tab>
          </nav>

          {/* The browser checks required, type="email" and minLength before submitting; the server checks again */}
          <form onSubmit={submit} className="mt-6 space-y-4">
            {isSignup && (
              <Field
                label="Name"
                icon={UserIcon}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="Your name"
                minLength={2}
                maxLength={50}
              />
            )}
            <Field
              label="Email"
              icon={MailIcon}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              maxLength={100}
            />
            <Field
              label="Password"
              icon={LockIcon}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              placeholder="At least 8 characters"
              minLength={8}
              maxLength={100}
              hint={isSignup ? 'Please remember it, because it cannot be reset.' : undefined}
            >
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </Field>

            {error && (
              <p
                className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                role="alert"
              >
                <AlertIcon className="h-5 w-5 shrink-0" />
                {error}
              </p>
            )}
            <button type="submit" disabled={busy || !ready} className="btn-primary w-full py-3">
              {busy ? 'Please wait…' : title}
            </button>
          </form>

          {/* These buttons only fill in the form */}
          {demoAccounts && !isSignup && (
            <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
              <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">Use a demo account</h2>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    disabled={busy || !ready}
                    onClick={() => fillDemo(role)}
                    className="btn-secondary px-2"
                  >
                    {DEMO_LABELS[role]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// The coloured panel (hidden on phones, so the form comes first there)
function InfoPanel() {
  const benefits = [
    { icon: SearchIcon, text: 'Find your past searches again' },
    { icon: TagIcon, text: 'Go back to products you opened' },
    { icon: ScaleIcon, text: 'Keep the results of your price checks' },
  ];
  return (
    <div className="hidden flex-col justify-between bg-linear-to-br from-brand-600 to-brand-900 p-10 text-white md:flex">
      <div className="flex items-center gap-2.5 text-lg font-bold">
        <LogoMark />
        PriceScout
      </div>
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-balance">Pay the right price, every time.</h2>
        <ul className="mt-8 space-y-4">
          {benefits.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15">
                <Icon className="h-5 w-5" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-brand-100">Live prices from 14 Pakistani stores</p>
    </div>
  );
}

function Tab({ to, state, active, children }) {
  return (
    <Link
      to={to}
      state={state}
      aria-current={active ? 'page' : undefined}
      className={`rounded-lg py-2 text-center text-sm font-semibold transition ${
        active
          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
      }`}
    >
      {children}
    </Link>
  );
}

// One input with its label and icon. children = something on the right side (the show password button).
function Field({ label, icon: Icon, hint, children, ...inputProps }) {
  const id = useId(); // connects the label and the hint to the input
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="relative mt-1">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          required
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`input py-3 pl-11 ${children ? 'pr-11' : ''}`}
          {...inputProps}
        />
        {children}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}
