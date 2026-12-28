// Controllers for the dashboard. routes/index.js decides which role may call each one.
import { listActivity } from '../services/activityService.js';
import {
  PRODUCT_STATUS,
  createUser,
  deleteUser,
  findProducts,
  getStatistics,
  listUsers,
  setProductHidden,
  setUserBlocked,
  setUserRole,
} from '../services/manageService.js';
import { STORES } from '../scrapers/stores.js';
import { ROLES } from '../utils/roles.js';
import { ApiError, isObjectId, parseIntParam, requireEmail, requirePassword, requireString } from '../utils/validate.js';

function requireRoleName(role) {
  if (!ROLES.includes(role)) throw new ApiError(400, `"role" must be one of: ${ROLES.join(', ')}`);
  return role;
}

function requireId(req) {
  if (!isObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  return req.params.id;
}

// GET /api/manage/stats   (manager; admins also get the number of accounts)
export async function stats(req, res) {
  res.json(await getStatistics(req.user));
}

// GET /api/manage/products?q=&status=&store=&page=   (manager)
export async function products(req, res) {
  const { q, status = 'all', store = '' } = req.query;
  if (!Object.keys(PRODUCT_STATUS).includes(status)) throw new ApiError(400, 'Unknown status');
  if (store && !STORES.some((s) => s.id === store)) throw new ApiError(400, 'Unknown store');

  const search = typeof q === 'string' ? q.slice(0, 80) : '';
  const page = parseIntParam(req.query.page, 'page', { min: 1, max: 100000, fallback: 1 });
  res.json(await findProducts({ search, status, store, page }));
}

// PATCH /api/manage/products/:id   body: { hidden: true or false }   (manager)
export async function updateProduct(req, res) {
  const id = requireId(req);
  const hidden = req.body?.hidden;
  if (typeof hidden !== 'boolean') throw new ApiError(400, '"hidden" must be true or false');
  await setProductHidden(req.user, id, hidden);
  res.json({ ok: true });
}

// GET /api/manage/users   (admin)
export async function users(req, res) {
  res.json({ results: await listUsers(req.user) });
}

// POST /api/manage/users   body: { name, email, password, role }   (admin)
export async function addUser(req, res) {
  await createUser(req.user, {
    name: requireString(req.body?.name, 'name', { min: 2, max: 50 }),
    email: requireEmail(req.body?.email),
    password: requirePassword(req.body?.password),
    role: requireRoleName(req.body?.role),
  });
  res.status(201).json({ ok: true });
}

// PATCH /api/manage/users/:id   body: { role } or { blocked: true or false }   (admin)
export async function updateUser(req, res) {
  const id = requireId(req);
  const blocked = req.body?.blocked;
  if (typeof blocked === 'boolean') await setUserBlocked(req.user, id, blocked);
  else await setUserRole(req.user, id, requireRoleName(req.body?.role));
  res.json({ ok: true });
}

// DELETE /api/manage/users/:id   (admin)
export async function removeUser(req, res) {
  await deleteUser(req.user, requireId(req));
  res.json({ ok: true });
}

// GET /api/manage/activity   (admin)
export async function activity(req, res) {
  res.json({ results: await listActivity() });
}
