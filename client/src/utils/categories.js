// The shopping categories (the same ids as the server) and how each one looks on screen.
export const CATEGORIES = [
  { id: 'electronics', label: 'Electronics', icon: '📱', gradient: 'from-sky-400 to-indigo-500' },
  { id: 'fashion', label: 'Clothes & Fashion', icon: '👗', gradient: 'from-fuchsia-400 to-rose-500' },
  { id: 'grocery', label: 'Grocery', icon: '🛒', gradient: 'from-lime-400 to-green-600' },
  { id: 'beauty', label: 'Beauty & Care', icon: '🧴', gradient: 'from-amber-300 to-orange-500' },
  { id: 'home', label: 'Home & Appliances', icon: '🏠', gradient: 'from-teal-400 to-cyan-600' },
];

// Used when a product has no category
const UNKNOWN_CATEGORY = { id: null, label: 'Product', icon: '🛍️', gradient: 'from-brand-400 to-brand-600' };

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) || UNKNOWN_CATEGORY;
}

// Colour dot and label for each kind of shop in the nearby list
export const SHOP_KIND_STYLE = {
  electronics: { color: '#6366f1', label: 'Electronics' },
  fashion: { color: '#ec4899', label: 'Clothes' },
  grocery: { color: '#16a34a', label: 'Grocery' },
  beauty: { color: '#f59e0b', label: 'Beauty' },
  home: { color: '#0891b2', label: 'Home' },
  mall: { color: '#7c3aed', label: 'Mall' },
  other: { color: '#64748b', label: 'Shop' },
};
