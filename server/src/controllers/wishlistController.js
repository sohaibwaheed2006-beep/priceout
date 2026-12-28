// Controllers for the wishlist (only for logged-in users).
import { addToWishlist, listWishlist, removeFromWishlist } from '../services/wishlistService.js';
import { ApiError, isObjectId } from '../utils/validate.js';

function requireProductId(req) {
  if (!isObjectId(req.params.id)) throw new ApiError(400, 'Invalid item id');
  return req.params.id;
}

// GET /api/wishlist
export async function getWishlist(req, res) {
  res.json({ results: await listWishlist(req.user) });
}

// PUT /api/wishlist/:id   saves a product (:id is the product)
export async function saveProduct(req, res) {
  await addToWishlist(req.user, requireProductId(req));
  res.json({ ok: true });
}

// DELETE /api/wishlist/:id   removes a product
export async function removeProduct(req, res) {
  await removeFromWishlist(req.user, requireProductId(req));
  res.json({ ok: true });
}
