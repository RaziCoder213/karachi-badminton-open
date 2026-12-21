import { methodNotAllowed, parseJsonBody, sendJson } from '../../lib/http.js';
import { getBackendConfig, getSupabaseAnonClient, PREVIEW_TOKEN } from '../../lib/auth.js';

export default async function handler(req, res) {
  const cfg = getBackendConfig();

  if (req.method === 'GET') {
    if (cfg.misconfigured) {
      return sendJson(res, 503, {
        ok: false,
        mode: 'misconfigured',
        error: 'Set both SUPABASE_URL and SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in Vercel environment variables.'
      });
    }
    return sendJson(res, 200, {
      ok: true,
      mode: cfg.mode,
      supabaseConfigured: cfg.mode === 'supabase',
      requiresPasswordAuth: cfg.mode === 'supabase'
    });
  }

  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['GET', 'POST']);
  }

  if (cfg.misconfigured) {
    return sendJson(res, 503, {
      ok: false,
      error: 'Supabase environment variables are partially configured.'
    });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
  }

  // Preview Mode sign-in when Supabase env vars are not wired yet
  if (cfg.mode === 'demo_preview') {
    return sendJson(res, 200, {
      ok: true,
      mode: 'demo_preview',
      access_token: PREVIEW_TOKEN,
      user: {
        email: 'organizer-preview@karachiopen.local',
        role: 'preview_organizer'
      }
    });
  }

  // Live Supabase Auth email + password sign-in
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) {
    return sendJson(res, 400, { ok: false, error: 'Please enter both your organizer email and password.' });
  }

  if (cfg.adminEmails.length > 0 && !cfg.adminEmails.includes(email)) {
    return sendJson(res, 403, { ok: false, error: 'This email is not on the organizer ADMIN_EMAILS allowlist.' });
  }

  const anonClient = getSupabaseAnonClient();
  if (!anonClient) {
    return sendJson(res, 503, {
      ok: false,
      error: 'SUPABASE_PUBLISHABLE_KEY (or legacy SUPABASE_ANON_KEY) is missing in Vercel environment variables.'
    });
  }

  const { data, error } = await anonClient.auth.signInWithPassword({ email, password });
  if (error || !data?.session?.access_token) {
    return sendJson(res, 401, { ok: false, error: 'Invalid organizer email or password.' });
  }

  return sendJson(res, 200, {
    ok: true,
    mode: 'supabase',
    access_token: data.session.access_token,
    expires_at: data.session.expires_at,
    user: {
      email: data.user.email,
      role: 'organizer'
    }
  });
}
