import { methodNotAllowed, parseJsonBody, sendJson } from '../../lib/http.js';
import { requireAdmin } from '../../lib/auth.js';
import { validateSettingsPatch } from '../../lib/validation.js';
import { getSettings, updateSettings } from '../../lib/store.js';

export default async function handler(req, res) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (req.method === 'GET') {
    try {
      const result = await getSettings();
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

    const parsed = validateSettingsPatch(body);
    if (!parsed.ok) return sendJson(res, 400, { ok: false, error: parsed.error });

    try {
      const result = await updateSettings(parsed.data, admin.email);
      return sendJson(res, 200, { ok: true, ...result });
    } catch (err) {
      return sendJson(res, err.statusCode || 500, { ok: false, error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'PATCH']);
}
