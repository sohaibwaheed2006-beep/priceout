// The wishlist of a logged-in user.
import { Listing } from '../models/Listing.js';
import { WishlistItem } from '../models/WishlistItem.js';
import { ApiError } from '../utils/validate.js';
import { toListingCard } from './searchService.js';

const MAX_ITEMS = 100;

/** The saved products, newest first, with today's price and the price on the day they were saved. */
export async function listWishlist(user) {
  // populate replaces the product id with the product itself
  const items = await WishlistItem.find({ user: user._id }).sort({ date: -1 }).populate('listing').lean();
  return items
    .filter((item) => item.listing && !item.listing.hidden) // not the products a manager has hidden
    .map((item) => ({ ...toListingCard(item.listing), priceWhenSaved: item.priceWhenSaved, savedAt: item.date }));
}

export async function addToWishlist(user, listingId) {
  const listing = await Listing.findOne({ _id: listingId, hidden: { $ne: true } }).lean();
  if (!listing) throw new ApiError(404, 'Item not found');
  if ((await WishlistItem.countDocuments({ user: user._id })) >= MAX_ITEMS) {
    throw new ApiError(400, `Your wishlist is full (${MAX_ITEMS} products). Please remove some first.`);
  }
  // $setOnInsert: a product that is already saved keeps its old price and date
  await WishlistItem.updateOne(
    { user: user._id, listing: listingId },
    { $setOnInsert: { priceWhenSaved: listing.price, date: new Date() } },
    { upsert: true }
  );
}

// `user` is part of the filter, so nobody can change the wishlist of another person
export async function removeFromWishlist(user, listingId) {
  await WishlistItem.deleteOne({ user: user._id, listing: listingId });
}

export async function isOnWishlist(user, listingId) {
  return Boolean(await WishlistItem.exists({ user: user._id, listing: listingId }));
}
