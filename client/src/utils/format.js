// Helpers that turn numbers and dates into readable text.

const pkrFormat = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 });

/** 114999 -> "Rs 114,999" */
export function formatPrice(value) {
  return value == null ? '—' : `Rs ${pkrFormat.format(value)}`;
}

/** A date -> "just now", "5 min ago", "3 h ago", "2 d ago" */
export function formatRelativeTime(date) {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** A date -> "25 Dec 2026" */
export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** 0.45 -> "450 m", 3.2 -> "3.2 km" */
export function formatDistance(km) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
