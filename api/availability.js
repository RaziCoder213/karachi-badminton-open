import { methodNotAllowed, sendJson } from '../lib/http.js';
import { getPublicAvailability } from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  try {
    const availability = await getPublicAvailability();
    return sendJson(res, 200, { ok: true, ...availability });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || 'Unable to fetch tournament availability.'
    });
  }
}
