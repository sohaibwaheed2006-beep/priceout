// Reports of wrong products: users send them, managers accept or reject them.
import { Listing } from '../models/Listing.js';
import { Report } from '../models/Report.js';
import { ApiError } from '../utils/validate.js';
import { logActivity } from './activityService.js';
import { setProductHidden } from './manageService.js';
import { toListingCard } from './searchService.js';

const MAX_SHOWN = 50; // the reports page shows the newest 50 reports

/** Did this user report this product, and is nobody finished with it yet? */
export async function hasOpenReport(user, listingId) {
  return Boolean(await Report.exists({ user: user._id, listing: listingId, status: 'open' }));
}

export async function createReport(user, { listingId, reason, comment }) {
  if (!(await Listing.exists({ _id: listingId, hidden: { $ne: true } }))) throw new ApiError(404, 'Item not found');
  if (await hasOpenReport(user, listingId)) throw new ApiError(409, 'You have already reported this product.');
  await Report.create({ user: user._id, listing: listingId, reason, comment });
}

/** Reports with this status, newest first. */
export async function listReports(manager, status) {
  const reports = await Report.find({ status })
    .sort({ date: -1 })
    .limit(MAX_SHOWN)
    .populate('listing')
    .populate('user', 'name demo')
    .lean();

  return reports
    .filter((report) => report.listing && report.user)
    .map((report) => ({
      id: String(report._id),
      reason: report.reason,
      comment: report.comment,
      status: report.status,
      // Anybody can open the demo manager, so it does not see the names of real people
      userName: manager.demo && !report.user.demo ? 'A user' : report.user.name,
      handledBy: report.handledBy,
      handledAt: report.handledAt,
      date: report.date,
      product: { ...toListingCard(report.listing), hidden: Boolean(report.listing.hidden) },
    }));
}

/** accepted = the product is hidden from the website, rejected = the product stays. */
export async function handleReport(manager, id, status) {
  const report = await Report.findById(id).populate('listing');
  if (!report) throw new ApiError(404, 'Report not found');
  if (report.status !== 'open') throw new ApiError(409, 'This report was already handled.');

  if (status === 'accepted') {
    // Hiding a product also accepts every open report about it, and writes to the activity log
    await setProductHidden(manager, report.listing._id, true);
    return;
  }
  report.status = 'rejected';
  report.handledBy = manager.name;
  report.handledAt = new Date();
  await report.save();
  await logActivity(manager, `Rejected a report about "${report.listing.title}" (${report.listing.storeName})`);
}
