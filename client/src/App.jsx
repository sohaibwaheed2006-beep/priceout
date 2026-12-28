// The page layout (navbar, page, footer) and which page belongs to which address.
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar.jsx';
import { VisitorNotice } from './components/VisitorNotice.jsx';
import { Footer } from './components/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import ItemPage from './pages/ItemPage.jsx';
import NearbyPage from './pages/NearbyPage.jsx';
import PriceCheckPage from './pages/PriceCheckPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import OverviewPage from './pages/dashboard/OverviewPage.jsx';
import ProductsPage from './pages/dashboard/ProductsPage.jsx';
import ReportsPage from './pages/dashboard/ReportsPage.jsx';
import UsersPage from './pages/dashboard/UsersPage.jsx';
import ActivityPage from './pages/dashboard/ActivityPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export default function App() {
  // Scroll back to the top whenever the shopper opens another page
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Hidden link for keyboard users: jump straight to the page content */}
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Navbar />
      <VisitorNotice />
      <main id="main" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/item/:id" element={<ItemPage />} />
          <Route path="/nearby" element={<NearbyPage />} />
          <Route path="/check" element={<PriceCheckPage />} />
          {/* key: changing between the two forms starts with empty fields */}
          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          {/* DashboardPage is the frame with the menu, the routes inside it are its pages */}
          <Route path="/dashboard" element={<DashboardPage />}>
            <Route index element={<OverviewPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="activity" element={<ActivityPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
