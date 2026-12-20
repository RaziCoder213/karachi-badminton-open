import { methodNotAllowed, sendJson } from '../lib/http.js';
import { getHealth } from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const health = await getHealth();
    return sendJson(res, health.ok ? 200 : 503, health);
  } catch {
    return sendJson(res, 500, { ok: false, error: 'Health check failed.' });
  }
}
