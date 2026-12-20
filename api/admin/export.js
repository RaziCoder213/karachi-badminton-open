import { getQueryParams, methodNotAllowed, sendJson } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { exportCsv } from '../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const query = getQueryParams(req);
  const type = query.get('type') === 'sponsors' ? 'sponsors' : 'players';

  try {
    const { filename, csv } = await exportCsv(type);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.end(csv);
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || 'Unable to generate CSV export.'
    });
  }
}
