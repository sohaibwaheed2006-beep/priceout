// The top of the account pages: name, log out button and the tabs "Profile", "My history" and "Wishlist".
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { RoleBadge } from './RoleBadge.jsx';

const tabClass = ({ isActive }) =>
  `-mb-px border-b-2 px-1 pb-3 text-sm font-semibold transition ${
    isActive
      ? 'border-brand-600 text-brand-700 dark:border-brand-400 dark:text-brand-300'
      : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
  }`;

export function AccountHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const logOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      window.alert(err.message);
    }
  };

  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-bold tracking-tight break-words sm:text-3xl">
            {user.name} <RoleBadge role={user.role} />
          </h1>
          <p className="mt-1 text-sm break-words text-slate-500 dark:text-slate-400">{user.email}</p>
        </div>
        <button type="button" onClick={logOut} className="btn-secondary">
          Log out
        </button>
      </div>
      <nav aria-label="My account" className="mt-6 flex gap-6 border-b border-slate-200 dark:border-slate-800">
        <NavLink to="/profile" className={tabClass}>
          Profile
        </NavLink>
        <NavLink to="/history" className={tabClass}>
          My history
        </NavLink>
        <NavLink to="/wishlist" className={tabClass}>
          Wishlist
        </NavLink>
      </nav>
    </header>
  );
}
