// One product card in a grid: photo, store, title, price, sale badge and stock.
// Clicking it opens the product page.
import { Link } from 'react-router-dom';
import { ProductImage } from './ProductImage.jsx';
import { formatPrice } from '../utils/format.js';

export function ListingCard({ listing }) {
  const { id, title, storeName, image, price, originalPrice, discountPct, inStock, category } = listing;
  return (
    <Link
      to={`/item/${id}`}
      className="card group flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg dark:hover:border-brand-700"
    >
      <div className="relative bg-white p-3">
        <ProductImage src={image} category={category} name={title} size="fill" />
        {discountPct > 0 && (
          <span className="absolute top-2 left-2 rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">
            −{discountPct}%
          </span>
        )}
        {!inStock && (
          <span className="absolute top-2 right-2 rounded-full bg-slate-800/80 px-2 py-0.5 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-slate-100 p-4 dark:border-slate-800">
        <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase dark:text-brand-400">{storeName}</p>
        <h3 className="line-clamp-2 text-sm leading-snug font-medium group-hover:text-brand-700 dark:group-hover:text-brand-300">
          {title}
        </h3>
        <div className="mt-auto flex items-baseline gap-2 pt-2">
          <span className="text-lg font-bold tracking-tight tabular-nums">{formatPrice(price)}</span>
          {originalPrice && (
            <span className="text-xs text-slate-400 tabular-nums line-through">{formatPrice(originalPrice)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
