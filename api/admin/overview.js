import { methodNotAllowed, sendJson } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { getAdminOverview } from '../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const overview = await getAdminOverview();
    return sendJson(res, 200, { ok: true, ...overview });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || 'Unable to load admin overview.'
    });
  }
}
