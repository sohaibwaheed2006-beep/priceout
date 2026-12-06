import { useState } from 'react';
import { getCategory } from '../utils/categories.js';

// Tailwind classes for each size
const SIZES = {
  sm: 'h-10 w-10 rounded-xl text-xl',
  md: 'h-20 w-20 rounded-2xl text-3xl',
  lg: 'h-40 w-40 rounded-3xl text-6xl sm:h-48 sm:w-48',
  fill: 'aspect-square w-full rounded-xl text-5xl',
};

// The store's product photo, or a coloured box with the category emoji if the photo is missing or fails to load.
export function ProductImage({ src, category, name, size = 'md' }) {
  const [failed, setFailed] = useState(false); // set to true by onError when the photo cannot load
  const { icon, gradient } = getCategory(category);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`shrink-0 bg-white object-contain p-1 ${SIZES[size]}`}
      />
    );
  }
  return (
    <div role="img" aria-label={name} className={`grid shrink-0 place-items-center bg-linear-to-br ${gradient} ${SIZES[size]}`}>
      <span aria-hidden="true">{icon}</span>
    </div>
  );
}
