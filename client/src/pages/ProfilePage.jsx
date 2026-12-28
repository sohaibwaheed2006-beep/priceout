// "Profile" page (/profile), for every role: the details of the account, changing the name
// and the password, and deleting the account.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { AccountHeader } from '../components/AccountHeader.jsx';
import { ActionMessage } from '../components/ActionMessage.jsx';
import { PasswordField } from '../components/FormField.jsx';
import { EmptyState } from '../components/StateMessages.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { formatDate } from '../utils/format.js';
import { ROLE_LABEL } from '../utils/roles.js';

export default function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, ready } = useAuth();
  if (!ready) return <PageSkeleton />;

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        {user ? (
          <>
            <AccountHeader />
            <div className="space-y-6">
              <Details user={user} />
              <ChangePassword />
              <DeleteAccount />
            </div>
          </>
        ) : (
          <EmptyState
            icon="🔒"
            title="Log in to see your profile"
            action={
              <Link to="/login" state={{ from: '/profile' }} className="btn-primary">
                Log in
              </Link>
            }
          />
        )}
      </div>
    </div>
  );
}

function Details({ user }) {
  const rows = [
    ['Email', user.email],
    ['Role', ROLE_LABEL[user.role]],
    ['Joined', formatDate(user.createdAt)],
    ['Password last changed', user.passwordChangedAt ? formatDate(user.passwordChangedAt) : 'Never'],
  ];
  return (
    <section aria-labelledby="details-title" className="card p-5 sm:p-6">
      <h2 id="details-title" className="text-lg font-bold tracking-tight">
        Account details
      </h2>
      <dl className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-800">
        <NameRow name={user.name} />
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// The name, with an Edit button that changes it into an input
function NameRow({ name }) {
  const { updateName } = useAuth();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const startEditing = () => {
    setText(name);
    setError('');
    setEditing(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateName(text);
      setEditing(false);
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
      <dt className="text-slate-500 dark:text-slate-400">Name</dt>
      <dd className="font-medium">
        {editing ? (
          <form onSubmit={submit} className="flex flex-wrap gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Your name"
              required
              minLength={2}
              maxLength={50}
              autoFocus
              className="input max-w-xs py-1.5"
            />
            <button type="submit" disabled={busy} className="btn-primary px-3 py-1.5">
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost px-3 py-1.5">
              Cancel
            </button>
            {error && (
              <p className="w-full text-xs text-rose-600 dark:text-rose-400" role="alert">
                {error}
              </p>
            )}
          </form>
        ) : (
          <span className="flex items-center justify-between gap-4">
            <span className="min-w-0 break-words">{name}</span>
            <button
              type="button"
              onClick={startEditing}
              aria-label="Edit your name"
              className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Edit
            </button>
          </span>
        )}
      </dd>
    </div>
  );
}

const EMPTY_FORM = { currentPassword: '', newPassword: '', repeatPassword: '' };

function ChangePassword() {
  const { changePassword } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { ok: true or false, text }

  // The value and onChange of one input. Example: <PasswordField {...field('newPassword')} />
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.repeatPassword) {
      setMessage({ ok: false, text: 'The two new passwords are not the same.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm(EMPTY_FORM);
      setMessage({ ok: true, text: 'Your password was changed. Other browsers were logged out.' });
    } catch (err) {
      setMessage({ ok: false, text: err.message });
    }
    setBusy(false);
  };

  return (
    <section aria-labelledby="password-title" className="card p-5 sm:p-6">
      <h2 id="password-title" className="text-lg font-bold tracking-tight">
        Change password
      </h2>
      <form onSubmit={submit} className="mt-4 max-w-md space-y-4">
        <PasswordField label="Current password" autoComplete="current-password" {...field('currentPassword')} />
        <PasswordField label="New password" autoComplete="new-password" {...field('newPassword')} />
        <PasswordField label="New password again" autoComplete="new-password" {...field('repeatPassword')} />
        <ActionMessage message={message} />
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? 'Please wait…' : 'Change password'}
        </button>
      </form>
    </section>
  );
}

// Deleting asks for the password, so nobody else can do it on a computer that was left logged in
function DeleteAccount() {
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await deleteAccount(password);
      navigate('/');
    } catch (err) {
      setMessage({ ok: false, text: err.message });
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="delete-title" className="card p-5 sm:p-6">
      <h2 id="delete-title" className="text-lg font-bold tracking-tight">
        Delete account
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        This deletes your account, history, wishlist and reports. It cannot be undone.
      </p>
      {open ? (
        <form onSubmit={submit} className="mt-4 max-w-md space-y-4">
          <PasswordField
            label="Your password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <ActionMessage message={message} />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn bg-rose-600 text-white hover:bg-rose-700">
              {busy ? 'Please wait…' : 'Delete forever'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary mt-4 text-rose-600 dark:text-rose-400">
          Delete my account
        </button>
      )}
    </section>
  );
}
