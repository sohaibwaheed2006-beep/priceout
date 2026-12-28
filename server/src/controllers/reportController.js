// Controllers for reports: sending one (every logged-in user) and handling them (manager).
import { REPORT_REASONS, REPORT_STATUS } from '../models/Report.js';
import { createReport, handleReport, listReports } from '../services/reportService.js';
import { ApiError, isObjectId, requireString } from '../utils/validate.js';

// POST /api/reports   body: { listingId, reason, comment }
export async function sendReport(req, res) {
  const { listingId, reason, comment } = req.body || {};
  if (!isObjectId(listingId)) throw new ApiError(400, 'Invalid item id');
  if (!REPORT_REASONS.includes(reason)) throw new ApiError(400, 'Please choose what is wrong.');
  // The comment may be empty, except for "something else": then we need to know what it is
  const text = requireString(comment ?? '', 'comment', { min: 0, max: 300 });
  if (reason === 'other' && text === '') throw new ApiError(400, 'Please write what is wrong.');

  await createReport(req.user, { listingId, reason, comment: text });
  res.status(201).json({ ok: true });
}

// GET /api/manage/reports?status=   (manager)
export async function getReports(req, res) {
  const { status = 'open' } = req.query;
  if (!REPORT_STATUS.includes(status)) throw new ApiError(400, 'Unknown status');
  res.json({ results: await listReports(req.user, status) });
}

// PATCH /api/manage/reports/:id   body: { status: "accepted" or "rejected" }   (manager)
export async function updateReport(req, res) {
  if (!isObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  const status = req.body?.status;
  if (status !== 'accepted' && status !== 'rejected') throw new ApiError(400, '"status" must be accepted or rejected');
  await handleReport(req.user, req.params.id, status);
  res.json({ ok: true });
}
