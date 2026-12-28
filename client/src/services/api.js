// Every call from the website to our Express API is in this one file.
// In development, Vite forwards "/api" to http://localhost:5000 (see vite.config.js).

const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

const SERVER_DOWN_MESSAGE = 'Cannot reach the PriceScout server. Make sure the API is running.';

// Sends one request and returns the JSON answer. Throws an Error with a readable message if it fails.
async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method,
      signal, // lets useFetch cancel the request
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error(SERVER_DOWN_MESSAGE);
  }

  const data = await res.json().catch((err) => {
    if (err.name === 'AbortError') throw err; // cancelled while the answer was still arriving
    return null; // the answer was not JSON
  });

  if (!res.ok) {
    // Our API sends { error: { message } }. When the API is not running there is no JSON at all.
    let message = data?.error?.message;
    if (!message) message = res.status >= 500 ? SERVER_DOWN_MESSAGE : `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status; // e.g. 404, used by the item page
    throw error;
  }
  return data;
}

// Builds "?q=kurta&category=fashion", leaving out empty values
function queryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  return search.toString();
}

export const api = {
  // Searching
  search: (q, { category, refresh, signal } = {}) =>
    request(`/search?${queryString({ q, category, refresh: refresh ? 1 : undefined })}`, { signal }),
  suggest: (q, { signal } = {}) => request(`/suggest?${queryString({ q })}`, { signal }),
  describe: (text) => request('/ai/describe', { method: 'POST', body: { text } }),

  // One product
  getItem: (id, { signal } = {}) => request(`/items/${encodeURIComponent(id)}`, { signal }),
  getAdvice: (id, { signal } = {}) => request(`/items/${encodeURIComponent(id)}/advice`, { signal }),

  // Home page lists
  deals: ({ category, limit = 12, signal } = {}) => request(`/deals?${queryString({ category, limit })}`, { signal }),
  stores: ({ signal } = {}) => request('/stores', { signal }),

  // Shops and price check
  nearby: ({ lat, lng, kind, stores, radius }, { signal } = {}) =>
    request(`/nearby?${queryString({ lat, lng, kind, stores: stores?.join(','), radius })}`, { signal }),
  priceCheck: (payload) => request('/price-check', { method: 'POST', body: payload }),

  // Account. The browser keeps the login cookie and sends it with every request by itself.
  me: () => request('/auth/me'),
  signup: (details) => request('/auth/signup', { method: 'POST', body: details }),
  login: (details) => request('/auth/login', { method: 'POST', body: details }),
  demoAccount: (role) => request('/auth/demo', { method: 'POST', body: { role } }),
  changePassword: (details) => request('/auth/password', { method: 'POST', body: details }),
  updateName: (name) => request('/auth/me', { method: 'PATCH', body: { name } }),
  deleteAccount: (password) => request('/auth/delete', { method: 'POST', body: { password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // History of the logged-in user
  history: ({ signal } = {}) => request('/history', { signal }),
  deleteHistory: (id) => request(`/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearHistory: () => request('/history', { method: 'DELETE' }),

  // Wishlist and reports of the logged-in user
  wishlist: ({ signal } = {}) => request('/wishlist', { signal }),
  addToWishlist: (productId) => request(`/wishlist/${productId}`, { method: 'PUT' }),
  removeFromWishlist: (productId) => request(`/wishlist/${productId}`, { method: 'DELETE' }),
  sendReport: (report) => request('/reports', { method: 'POST', body: report }),

  // Dashboard: statistics, products and reports (manager), users and activity log (admin)
  manageStats: ({ signal } = {}) => request('/manage/stats', { signal }),
  manageProducts: (filters, { signal } = {}) => request(`/manage/products?${queryString(filters)}`, { signal }),
  setProductHidden: (id, hidden) => request(`/manage/products/${id}`, { method: 'PATCH', body: { hidden } }),
  manageReports: (status, { signal } = {}) => request(`/manage/reports?${queryString({ status })}`, { signal }),
  handleReport: (id, status) => request(`/manage/reports/${id}`, { method: 'PATCH', body: { status } }),
  createUser: (details) => request('/manage/users', { method: 'POST', body: details }),
  setUserBlocked: (id, blocked) => request(`/manage/users/${id}`, { method: 'PATCH', body: { blocked } }),
  manageUsers: ({ signal } = {}) => request('/manage/users', { signal }),
  setUserRole: (id, role) => request(`/manage/users/${id}`, { method: 'PATCH', body: { role } }),
  deleteUser: (id) => request(`/manage/users/${id}`, { method: 'DELETE' }),
  manageActivity: ({ signal } = {}) => request('/manage/activity', { signal }),
};
