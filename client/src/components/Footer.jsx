// The footer shown at the bottom of every page.
import { LogoMark } from './Icons.jsx';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 py-8 dark:border-slate-800">
      <div className="container-page flex flex-col items-center justify-between gap-4 text-sm text-slate-500 sm:flex-row dark:text-slate-400">
        <div className="flex items-center gap-2">
          <LogoMark className="h-6 w-6" />
          <span>
            <strong className="text-slate-700 dark:text-slate-200">PriceScout Pakistan</strong> · Pay the right price
          </span>
        </div>
        <p className="text-center sm:text-right">
          Live prices from public store pages · Shop addresses © OpenStreetMap contributors · Prices in PKR
        </p>
      </div>
    </footer>
  );
}
