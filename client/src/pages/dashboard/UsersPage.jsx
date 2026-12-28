// Dashboard > Users (/dashboard/users), only for admins:
// make accounts, change their role, block or unblock them, and delete them.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { api } from '../../services/api.js';
import { ActionMessage } from '../../components/ActionMessage.jsx';
import { EmptyState, ErrorState } from '../../components/StateMessages.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { formatDate } from '../../utils/format.js';
import { ROLES, ROLE_LABEL } from '../../utils/roles.js';
import { AddAccount } from './AddAccount.jsx';

export default function UsersPage() {
  useDocumentTitle('Manage users');
  const [params, setParams] = useSearchParams();
  const role = params.get('role') || ''; // empty = every role
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false); // is the "new account" form open?
  const { data, error, retry } = useFetch((signal) => api.manageUsers({ signal }), []);
  const { message, busy, run } = useAction(retry);

  if (error) return <ErrorState title="Could not load the users" error={error} onRetry={retry} />;
  if (!data) return <Skeleton className="h-96 rounded-2xl" />;

  // Keep the accounts that fit the search box and the role filter
  const words = text.trim().toLowerCase();
  const users = data.results.filter(
    (user) => (!role || user.role === role) && `${user.name} ${user.email}`.toLowerCase().includes(words)
  );

  const changeRole = (user, newRole) => {
    if (!window.confirm(`Change ${user.name} from ${ROLE_LABEL[user.role]} to ${ROLE_LABEL[newRole]}?`)) return;
    run(() => api.setUserRole(user.id, newRole), `The role of ${user.name} is now ${ROLE_LABEL[newRole]}.`);
  };

  const toggleBlocked = (user) => {
    if (!user.blocked && !window.confirm(`Block ${user.name}? This person is logged out and cannot log in again.`)) return;
    run(() => api.setUserBlocked(user.id, !user.blocked), `${user.name} is now ${user.blocked ? 'unblocked' : 'blocked'}.`);
  };

  const create = async (details) => {
    const worked = await run(() => api.createUser(details), `The account of ${details.name} was created.`);
    if (worked) setAdding(false); // when it failed, the form stays open with what was typed
  };

  const remove = (user) => {
    if (!window.confirm(`Delete the account of ${user.name} (${user.email}) and everything saved in it? This cannot be undone.`)) return;
    run(() => api.deleteUser(user.id), `The account of ${user.name} was deleted.`);
  };

  return (
    <section aria-labelledby="users-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="users-title" className="text-lg font-bold tracking-tight">
            Users
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every account on the website.</p>
        </div>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="btn-primary">
            Add account
          </button>
        )}
      </div>

      {adding && <AddAccount busy={busy} onSubmit={create} onCancel={() => setAdding(false)} />}

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by name or email"
          aria-label="Search by name or email"
          className="input"
        />
        <select
          value={role}
          onChange={(e) => setParams(e.target.value ? { role: e.target.value } : {})}
          aria-label="Role"
          className="input"
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
      </div>

      <ActionMessage message={message} />

      <div className="mt-4">
        {users.length === 0 ? (
          <EmptyState title="No accounts found" message="Try another name or role." />
        ) : (
          <UserTable users={users} busy={busy} onRole={changeRole} onBlock={toggleBlocked} onDelete={remove} />
        )}
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          {users.length} of {data.results.length} accounts
        </p>
      </div>
    </section>
  );
}

function UserTable({ users, busy, onRole, onBlock, onDelete }) {
  const { user: me } = useAuth();
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3 font-medium">Account</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Joined</th>
            <th className="px-2 py-3 font-medium sm:px-4">Role</th>
            <th className="py-3 pr-4 pl-2 sm:pl-4">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((user) => {
            const isMe = user.id === me.id;
            const locked = isMe || (me.demo && !user.demo); // the server refuses these changes too
            return (
              <tr key={user.id}>
                <td className="w-full max-w-0 px-4 py-3">
                  <p className="truncate font-medium">
                    {user.name}
                    {isMe && <span className="font-normal text-slate-500 dark:text-slate-400"> (you)</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  {user.blocked && <p className="mt-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400">Blocked</p>}
                </td>
                <td className="hidden px-4 py-3 whitespace-nowrap text-slate-500 md:table-cell dark:text-slate-400">
                  {formatDate(user.createdAt)}
                </td>
                <td className="px-2 py-3 sm:px-4">
                  <select
                    value={user.role}
                    disabled={locked || busy}
                    onChange={(e) => onRole(user, e.target.value)}
                    aria-label={`Role of ${user.name}`}
                    className="input w-auto px-2.5 py-1.5 disabled:opacity-60"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 pr-4 pl-2 sm:pl-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      disabled={locked || busy}
                      onClick={() => onBlock(user)}
                      aria-label={`${user.blocked ? 'Unblock' : 'Block'} ${user.name}`}
                      className="btn-secondary px-3 py-1.5"
                    >
                      {user.blocked ? 'Unblock' : 'Block'}
                    </button>
                    <button
                      type="button"
                      disabled={locked || busy}
                      onClick={() => onDelete(user)}
                      aria-label={`Delete ${user.name}`}
                      className="btn-secondary px-3 py-1.5"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
