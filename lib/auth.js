// Server-side Supabase Auth verification & graceful Preview Mode gate.

import { createClient } from '@supabase/supabase-js';
import { sendJson } from './http.js';

export const PREVIEW_TOKEN = 'kbo-preview-session';

export function getBackendConfig() {
  const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
  const supabasePublishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const supabaseSecretKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim();
  const supabaseJwksUrl = (
    process.env.SUPABASE_JWKS_URL ||
    (supabaseUrl ? `${supabaseUrl.replace(/\/+$/, '')}/auth/v1/.well-known/jwks.json` : '')
  ).trim();
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean);

  const hasUrl = Boolean(supabaseUrl);
  const hasSecret = Boolean(supabaseSecretKey);
  const keyFormat = supabaseSecretKey.startsWith('sb_secret_') || supabasePublishableKey.startsWith('sb_publishable_')
    ? 'modern'
    : (supabaseSecretKey || supabasePublishableKey ? 'legacy' : 'none');

  if (hasUrl && hasSecret) {
    return {
      mode: 'supabase',
      supabaseUrl,
      supabasePublishableKey,
      supabaseAnonKey: supabasePublishableKey,
      supabaseSecretKey,
      supabaseServiceKey: supabaseSecretKey,
      supabaseJwksUrl,
      keyFormat,
      adminEmails,
      misconfigured: false
    };
  }

  if (hasUrl !== hasSecret) {
    return {
      mode: 'misconfigured',
      supabaseUrl,
      supabasePublishableKey,
      supabaseAnonKey: supabasePublishableKey,
      supabaseSecretKey,
      supabaseServiceKey: supabaseSecretKey,
      supabaseJwksUrl,
      keyFormat,
      adminEmails,
      misconfigured: true
    };
  }

  return {
    mode: 'demo_preview',
    supabaseUrl: '',
    supabasePublishableKey: '',
    supabaseAnonKey: '',
    supabaseSecretKey: '',
    supabaseServiceKey: '',
    supabaseJwksUrl: '',
    keyFormat: 'none',
    adminEmails,
    misconfigured: false
  };
}

let cachedServiceClient = null;
let cachedServiceKeySig = '';

export function getSupabaseServiceClient() {
  const cfg = getBackendConfig();
  if (cfg.mode !== 'supabase') return null;
  const sig = `${cfg.supabaseUrl}::${cfg.supabaseSecretKey.slice(0, 12)}::${cfg.supabaseSecretKey.length}`;
  if (!cachedServiceClient || cachedServiceKeySig !== sig) {
    cachedServiceClient = createClient(cfg.supabaseUrl, cfg.supabaseSecretKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    cachedServiceKeySig = sig;
  }
  return cachedServiceClient;
}

export function getSupabaseAnonClient() {
  const cfg = getBackendConfig();
  if (cfg.mode !== 'supabase' || !cfg.supabasePublishableKey) return null;
  return createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export const getSupabasePublicClient = getSupabaseAnonClient;

function extractBearerToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || '';
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export async function requireAdmin(req, res) {
  const cfg = getBackendConfig();

  if (cfg.misconfigured) {
    sendJson(res, 503, {
      ok: false,
      error: 'Supabase environment variables are partially configured. Set both SUPABASE_URL and SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in Vercel.'
    });
    return null;
  }

  const token = extractBearerToken(req);
  if (!token) {
    sendJson(res, 401, { ok: false, error: 'Authentication required. Please sign in to the Admin Panel.' });
    return null;
  }

  if (cfg.mode === 'demo_preview') {
    if (token !== PREVIEW_TOKEN) {
      sendJson(res, 401, { ok: false, error: 'Preview session expired. Please re-enter Preview Mode.' });
      return null;
    }
    return {
      ok: true,
      mode: 'demo_preview',
      email: 'organizer-preview@karachiopen.local'
    };
  }

  const serviceClient = getSupabaseServiceClient();
  const { data, error } = await serviceClient.auth.getUser(token);
  if (error || !data?.user?.email) {
    sendJson(res, 401, { ok: false, error: 'Invalid or expired admin session. Please sign in again.' });
    return null;
  }

  const email = data.user.email.toLowerCase();
  if (cfg.adminEmails.length > 0 && !cfg.adminEmails.includes(email)) {
    sendJson(res, 403, { ok: false, error: 'This account is not authorized to access the Karachi Open Admin Panel.' });
    return null;
  }

  return {
    ok: true,
    mode: 'supabase',
    email
  };
}
