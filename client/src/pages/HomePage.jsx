// Home page: big search box, categories, current sales, "How it works" and the list of stores.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchBar } from '../components/SearchBar.jsx';
import { ListingCard } from '../components/ListingCard.jsx';
import { ListingGridSkeleton } from '../components/Skeleton.jsx';
import { EmptyState, ErrorState } from '../components/StateMessages.jsx';
import { DescribeDialog } from '../components/DescribeDialog.jsx';
import { ArrowRightIcon, ChatIcon, MapPinIcon, ScaleIcon, SearchIcon, SparkIcon, TagIcon } from '../components/Icons.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { api } from '../services/api.js';
import { CATEGORIES } from '../utils/categories.js';
import { formatRelativeTime } from '../utils/format.js';

// Quick links under the search box
const POPULAR = ['iPhone 16', 'Samsung Galaxy', 'Infinix Hot', 'Lawn suit', 'Kurta', 'Air fryer', 'LED TV', 'Perfume', 'Cooking oil'];

const STEPS = [
  { icon: SearchIcon, title: 'Search or describe', text: 'Type a product name, or describe it in English or Roman Urdu.' },
  { icon: ScaleIcon, title: 'Compare real stores', text: 'We check Pakistani stores live and match the same product across them.' },
  { icon: SparkIcon, title: 'Get a fair price range', text: 'Every saved price is analysed so you know what is cheap and what is too much.' },
  { icon: MapPinIcon, title: 'Find it nearby', text: 'See the address of the nearest branch or shop that sells it.' },
];

// "Sales right now": real discounts from the stores (GET /api/deals)
function SalesNow() {
  const { data, loading, error, retry } = useFetch((signal) => api.deals({ limit: 8, signal }), []);
  if (error) return <ErrorState title="Could not load sales" error={error} onRetry={retry} />;
  if (loading) return <ListingGridSkeleton count={8} />;
  if (!data.results.length) {
    return (
      <EmptyState
        icon="🏷️"
        title="No sales saved yet"
        message="Search for a few products (or run npm run warm) and real store discounts will show up here."
      />
    );
  }
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {data.results.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}

// "Stores we compare" with how many prices were saved from each (GET /api/stores)
function StoresGrid() {
  const { data } = useFetch((signal) => api.stores({ signal }), []);
  if (!data) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {data.stores.map((s) => (
        <li key={s.id} className="card p-4">
          <a href={s.website} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-brand-600">
            {s.name}
          </a>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {s.savedListings ? `${s.savedListings} prices saved` : 'Not searched yet'}
            {s.lastSeen ? ` · ${formatRelativeTime(s.lastSeen)}` : ''}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function HomePage() {
  useDocumentTitle();
  const [describeOpen, setDescribeOpen] = useState(false); // is the "Describe it" popup open?

  return (
    <>
      {/* Top section with the big search box */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-brand-200),transparent)] opacity-60 dark:bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-brand-900),transparent)]"
          aria-hidden="true"
        />
        <div className="container-page flex flex-col items-center py-14 text-center sm:py-20">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800 dark:bg-slate-900/70 dark:text-brand-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />
            Live prices from 14 Pakistani stores · nearby shop addresses
          </span>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-balance sm:text-6xl">
            Pay the right price. <span className="text-brand-600 dark:text-brand-400">Every time.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600 text-pretty dark:text-slate-400">
            Compare phones, clothes, groceries and more across real stores, see the fair price range, and find the
            closest shop that has it.
          </p>

          <SearchBar size="lg" autoFocus className="mt-10 max-w-2xl" />

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setDescribeOpen(true)} className="btn-secondary">
              <ChatIcon className="h-4 w-4" /> Describe it
            </button>
            <Link to="/check" className="btn-secondary">
              <TagIcon className="h-4 w-4" /> Check a shop’s price
            </Link>
          </div>

          <div className="mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">Popular:</span>
            {POPULAR.map((term) => (
              <Link key={term} to={`/search?q=${encodeURIComponent(term)}`} className="chip">
                {term}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Category tiles: each opens nearby shops of that kind */}
      <section className="container-page py-6" aria-label="Categories">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <Link
                to={`/nearby?kind=${c.id}`}
                className={`flex items-center gap-3 rounded-2xl bg-linear-to-br p-4 font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${c.gradient}`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {c.icon}
                </span>
                <span className="text-sm leading-tight">
                  {c.label}
                  <span className="block text-xs font-normal text-white/85">shops near you</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page py-10" aria-labelledby="deals-heading">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="deals-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
              Sales right now
            </h2>
            <p className="mt-1 text-slate-600 dark:text-slate-400">Real discounts seen on store websites in the last 3 days</p>
          </div>
          <Link
            to="/nearby?sale=1"
            className="hidden items-center gap-1 text-sm font-semibold text-brand-700 hover:underline sm:inline-flex dark:text-brand-300"
          >
            Shops with sales near me <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
        <SalesNow />
      </section>

      <section className="container-page py-10" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="card relative p-6">
              <span className="absolute top-5 right-5 text-4xl font-black text-slate-100 dark:text-slate-800" aria-hidden="true">
                {i + 1}
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page py-10" aria-labelledby="stores-heading">
        <h2 id="stores-heading" className="text-2xl font-bold tracking-tight">
          Stores we compare
        </h2>
        <p className="mt-1 mb-5 text-sm text-slate-600 dark:text-slate-400">
          Prices are read politely from each store’s public search (we respect robots.txt and wait between requests).
        </p>
        <StoresGrid />
      </section>

      <DescribeDialog open={describeOpen} onClose={() => setDescribeOpen(false)} />
    </>
  );
}
