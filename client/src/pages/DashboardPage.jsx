// The frame around every dashboard page (/dashboard/...): title, log out button and the menu.
// The menu has a Manager section and an Admin section. Managers only get the first one.
// Hiding things here is only for looks: the server checks the role again on every request.
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { EmptyState } from '../components/StateMessages.jsx';
import { RoleBadge } from '../components/RoleBadge.jsx';
import { PageSkeleton } from '../components/Skeleton.jsx';
import { ClockIcon, DashboardIcon, FlagIcon, TagIcon, UsersIcon } from '../components/Icons.jsx';
import { hasRole } from '../utils/roles.js';

const SECTIONS = [
  {
    title: 'Manager',
    role: 'manager', // the lowest role that may open these pages
    links: [
      { to: '/dashboard', label: 'Overview', icon: DashboardIcon },
      { to: '/dashboard/products', label: 'Products', icon: TagIcon },
      { to: '/dashboard/reports', label: 'Reports', icon: FlagIcon },
    ],
  },
  {
    title: 'Admin',
    role: 'admin',
    links: [
      { to: '/dashboard/users', label: 'Users', icon: UsersIcon },
      { to: '/dashboard/activity', label: 'Activity log', icon: ClockIcon },
    ],
  },
];

export default function DashboardPage() {
  const { user, ready } = useAuth();
  const { pathname } = useLocation();

  if (!ready) return <PageSkeleton />;
  if (!user || !hasRole(user.role, 'manager')) {
    return (
      <div className="container-page py-8">
        <NoAccess user={user} />
      </div>
    );
  }

  const mySections = SECTIONS.filter((section) => hasRole(user.role, section.role));
  // A manager can still type the address of an admin page, for example /dashboard/users
  const page = pathname.replace(/\/$/, ''); // "/dashboard/" is the same page as "/dashboard"
  const mayOpenPage = mySections.some((section) => section.links.some((link) => link.to === page));

  return (
    <div className="container-page py-8">
      <Header user={user} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
        <Menu sections={mySections} />
        {/* Outlet is the page that belongs to the address (see App.jsx) */}
        <div className="min-w-0">{mayOpenPage ? <Outlet /> : <NoAccess user={user} />}</div>
      </div>
    </div>
  );
}

function Header({ user }) {
  const { logout } = useAuth();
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
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
      <div className="min-w-0">
        <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight sm:text-3xl">
          Dashboard <RoleBadge role={user.role} />
        </h1>
        <p className="mt-1 text-sm break-words text-slate-500 dark:text-slate-400">
          {user.name} · {user.email}
        </p>
      </div>
      <button type="button" onClick={logOut} className="btn-secondary">
        Log out
      </button>
    </div>
  );
}

// On a computer the menu is on the left, on a phone it is above the page
function Menu({ sections }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition ${
      isActive
        ? 'bg-brand-600 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
    }`;

  return (
    <nav aria-label="Dashboard" className="space-y-4 lg:space-y-6">
      {sections.map((section) => (
        <div key={section.title} className="grid grid-cols-2 gap-1 lg:grid-cols-1">
          <h2 className="col-span-full px-3 pb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
            {section.title}
          </h2>
          {section.links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end className={linkClass}>
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

// Shown to visitors, and to accounts whose role is too low for the page
function NoAccess({ user }) {
  useDocumentTitle('No access');
  const { pathname } = useLocation();
  return (
    <EmptyState
      icon="🔒"
      title={user ? 'You do not have access' : 'Please log in'}
      message={user ? 'Your account cannot open this page.' : 'You need to log in to open this page.'}
      action={
        <Link to={user ? '/' : '/login'} state={{ from: pathname }} className="btn-primary">
          {user ? 'Back to home' : 'Log in'}
        </Link>
      }
    />
  );
}
