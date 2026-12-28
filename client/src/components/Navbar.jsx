// The top bar: logo, search box, links to "Nearby shops" and "Check price", the dashboard link
// (only for managers and admins), the account link
// ("Log in", or the user's name) and the dark mode button.
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { hasRole } from '../utils/roles.js';
import { DashboardIcon, LogoMark, MapPinIcon, MoonIcon, SunIcon, TagIcon, UserIcon } from './Icons.jsx';
import { SearchBar } from './SearchBar.jsx';

// NavLink tells us if its page is open, so the current page's link is highlighted
const navClass = ({ isActive }) =>
  `btn-ghost px-3 ${isActive ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white' : ''}`;

// The account pages. The link with the user's name is highlighted on all of them.
const ACCOUNT_PAGES = ['/profile', '/history', '/wishlist'];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, ready } = useAuth();
  const { pathname, search, state } = useLocation();
  // The home and search pages have their own big search bar
  const showSearch = pathname !== '/' && pathname !== '/search';
  // After logging in, the shopper returns to the page that is open now
  const onAuthPage = pathname === '/login' || pathname === '/signup';
  const loginState = onAuthPage ? state : { from: pathname + search };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="container-page flex h-16 items-center gap-3">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 rounded-lg" aria-label="PriceScout home">
          <LogoMark />
          <span className="hidden text-lg font-bold tracking-tight sm:inline">
            Price<span className="text-brand-600 dark:text-brand-400">Scout</span>
            <span className="ml-1 text-xs font-semibold text-emerald-600">PK</span>
          </span>
        </Link>

        <div className="hidden flex-1 justify-center lg:flex">{showSearch && <SearchBar className="max-w-md" />}</div>

        <nav aria-label="Main" className="ml-auto flex items-center gap-0.5">
          <NavLink to="/nearby" className={navClass}>
            <MapPinIcon className="h-5 w-5" />
            <span className="hidden md:inline">Nearby shops</span>
          </NavLink>
          <NavLink to="/check" className={navClass}>
            <TagIcon className="h-5 w-5" />
            <span className="hidden md:inline">Check price</span>
          </NavLink>
          {user && hasRole(user.role, 'manager') && (
            <NavLink to="/dashboard" className={navClass} aria-label="Dashboard">
              <DashboardIcon className="h-5 w-5" />
              <span className="hidden md:inline">Dashboard</span>
            </NavLink>
          )}
          {/* Invisible until we know if somebody is logged in, so the text does not jump */}
          {user ? (
            <NavLink
              to="/profile"
              className={navClass({ isActive: ACCOUNT_PAGES.includes(pathname) })}
              aria-label={`${user.name}: my profile`}
              title="My profile"
            >
              <UserIcon className="h-5 w-5" />
              <span className="hidden max-w-36 truncate md:inline">{user.name}</span>
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              state={loginState}
              className={(link) => `${navClass(link)} ${ready ? '' : 'invisible'}`}
              aria-label="Log in"
            >
              <UserIcon className="h-5 w-5" />
              <span className="hidden md:inline">Log in</span>
            </NavLink>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-ghost p-2.5"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </nav>
      </div>

      {showSearch && (
        <div className="container-page pb-3 lg:hidden">
          <SearchBar />
        </div>
      )}
    </header>
  );
}
