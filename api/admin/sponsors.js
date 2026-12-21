import { getQueryParams, methodNotAllowed, parseJsonBody, sendJson } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { validateSponsorPatch } from '../../lib/validation.js';
import { deleteSponsor, listSponsors, updateSponsor } from '../../lib/store.js';

export default async function handler(req, res) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const query = getQueryParams(req);

  if (req.method === 'GET') {
    try {
      const result = await listSponsors({
        status: query.get('status') || '',
        tier: query.get('tier') || '',
        q: query.get('q') || ''
      });
      return sendJson(res, 200, { ok: true, ...result });
    } catch (err) {
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'PATCH') {
    let body;
    try {
      body = await parseJsonBody(req);
    } catch (err) {
      return sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
    }

    const id = query.get('id') || body.id;
    if (!id) return sendJson(res, 400, { ok: false, error: 'Missing sponsor enquiry id.' });

    const parsed = validateSponsorPatch(body);
    if (!parsed.ok) return sendJson(res, 400, { ok: false, error: parsed.error });

    try {
      const result = await updateSponsor(String(id), parsed.data, admin.email);
      return sendJson(res, 200, { ok: true, ...result });
    } catch (err) {
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'DELETE') {
    const id = query.get('id');
    if (!id) return sendJson(res, 400, { ok: false, error: 'Missing sponsor enquiry id.' });

    try {
      const result = await deleteSponsor(String(id), admin.email);
      return sendJson(res, 200, { ok: true, ...result });
    } catch (err) {
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'PATCH', 'DELETE']);
}
