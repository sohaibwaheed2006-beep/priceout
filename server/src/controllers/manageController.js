// Controllers for the dashboard. routes/index.js decides which role may call each one.
import {
  deleteUser,
  findProducts,
  getStatistics,
  listUsers,
  setProductHidden,
  setUserRole,
} from '../services/manageService.js';
import { ROLES } from '../utils/roles.js';
import { ApiError, isObjectId } from '../utils/validate.js';

function requireId(req) {
  if (!isObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  return req.params.id;
}

// GET /api/manage/stats   (manager)
export async function stats(req, res) {
  res.json(await getStatistics());
}

// GET /api/manage/products?q=   (manager)
export async function products(req, res) {
  const search = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
  res.json({ results: await findProducts(search) });
}

// PATCH /api/manage/products/:id   body: { hidden: true or false }   (manager)
export async function updateProduct(req, res) {
  const id = requireId(req);
  const hidden = req.body?.hidden;
  if (typeof hidden !== 'boolean') throw new ApiError(400, '"hidden" must be true or false');
  await setProductHidden(id, hidden);
  res.json({ ok: true });
}

// GET /api/manage/users   (admin)
export async function users(req, res) {
  res.json({ results: await listUsers(req.user) });
}

// PATCH /api/manage/users/:id   body: { role }   (admin)
export async function updateUser(req, res) {
  const id = requireId(req);
  const role = req.body?.role;
  if (!ROLES.includes(role)) throw new ApiError(400, `"role" must be one of: ${ROLES.join(', ')}`);
  await setUserRole(req.user, id, role);
  res.json({ ok: true });
}

// DELETE /api/manage/users/:id   (admin)
export async function removeUser(req, res) {
  await deleteUser(req.user, requireId(req));
  res.json({ ok: true });
}
