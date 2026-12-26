import test from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../scripts/local-server.mjs';
import { normalizePakistanPhone, validatePlayerBooking } from '../lib/validation.js';
import { resetPreviewStoreForTests } from '../lib/store.js';
import { resetRateLimitsForTests, csvEscape } from '../lib/http.js';
import { getBackendConfig } from '../lib/auth.js';

let server;
let baseUrl;

function clearSupabaseEnv() {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  delete process.env.SUPABASE_SECRET_KEY;
  delete process.env.SUPABASE_JWKS_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
}

test.before(async () => {
  clearSupabaseEnv();
  resetPreviewStoreForTests();
  resetRateLimitsForTests();
  server = createAppServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
});

test('Pakistani WhatsApp normalization & CSV formula-injection guard', () => {
  assert.equal(normalizePakistanPhone('0316-1412633'), '+923161412633');
  assert.equal(normalizePakistanPhone('3161412633'), '+923161412633');
  assert.equal(normalizePakistanPhone('+92 316 1412633'), '+923161412633');
  assert.equal(normalizePakistanPhone('00923161412633'), '+923161412633');
  assert.equal(normalizePakistanPhone('123'), null);

  assert.equal(csvEscape('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(csvEscape('+923161412633'), "'+923161412633");
  assert.equal(csvEscape('Normal, text'), '"Normal, text"');

  const spamCheck = validatePlayerBooking({ website: 'https://spam.example', name: 'Bot' });
  assert.equal(spamCheck.ok, false);
  assert.equal(spamCheck.isSpam, true);
});

test('GET /api/health and GET /api/availability return 200 without PII', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.mode, 'demo_preview');

  const availRes = await fetch(`${baseUrl}/api/availability`);
  assert.equal(availRes.status, 200);
  const avail = await availRes.json();
  assert.equal(avail.ok, true);
  assert.equal(avail.settings.max_players, 32);
  assert.equal(avail.settings.max_doubles_teams, 16);
  assert.equal(typeof avail.counts.remaining_slots, 'number');
  assert.equal(avail.demand.player_target, 32);
  assert.equal(typeof avail.demand.player_count, 'number');
  assert.equal(typeof avail.demand.sponsor_interest_count, 'number');
  assert.ok(Array.isArray(avail.demand.top_areas));
  assert.ok(avail.demand.top_areas.some(a => a.area === 'DHA'));
  // Ensure no player phone numbers or names leak in availability response
  const rawAvail = JSON.stringify(avail);
  assert.equal(rawAvail.includes('+923002418811'), false);
  assert.equal(rawAvail.includes('Hamza Siddiqui'), false);
});

test('POST /api/bookings validates, creates KBO-P code, and blocks duplicate phone+format', async () => {
  const badRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', phone: 'not-a-phone' })
  });
  assert.equal(badRes.status, 400);

  const payload = {
    name: 'Zainab Tariq',
    phone: '0301-5551234',
    ageGroup: '18–24',
    area: 'Clifton Block 2',
    format: 'Doubles',
    level: 'Intermediate',
    partner: 'Yes',
    partnerName: 'Sana Malik',
    partnerPhone: '03015551235',
    feeInterest: true
  };
  const okRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  assert.equal(okRes.status, 201);
  const created = await okRes.json();
  assert.equal(created.ok, true);
  assert.match(created.booking.booking_code, /^KBO-P-\d{4}$/);
  assert.equal(created.booking.booking_status, 'new');

  // Duplicate submission for same normalized phone + format should return 409
  const dupRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, phone: '+92 301 5551234' })
  });
  assert.equal(dupRes.status, 409);
});

test('POST /api/sponsors creates KBO-S reference code', async () => {
  const res = await fetch(`${baseUrl}/api/sponsors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business: 'CourtSide Cafe Karachi',
      contact: 'Farhan Aziz',
      phone: '0322-9988776',
      category: 'Food & beverage',
      tier: 'Gold Partner — PKR 10,000',
      contribution: 'Post-match energy drinks and vouchers'
    })
  });
  assert.equal(res.status, 201);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.match(data.sponsor.reference_code, /^KBO-S-\d{4}$/);
});

test('Admin auth, overview, booking/sponsor updates, live settings & CSV export', async () => {
  // Unauthenticated admin request fails with 401
  const unauth = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(unauth.status, 401);

  // Obtain preview token
  const authRes = await fetch(`${baseUrl}/api/admin/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'preview' })
  });
  assert.equal(authRes.status, 200);
  const authData = await authRes.json();
  const headers = {
    Authorization: `Bearer ${authData.access_token}`,
    'Content-Type': 'application/json'
  };

  // Overview + Demand Validation Scorecard
  const ovRes = await fetch(`${baseUrl}/api/admin/overview`, { headers });
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();
  assert.equal(ov.ok, true);
  assert.ok(ov.kpis.total_players >= 7);
  assert.ok(ov.demand_validation);
  assert.ok(['collecting_demand', 'promising_traction', 'ready_to_launch'].includes(ov.demand_validation.verdict));
  assert.equal(ov.demand_validation.player_count, ov.kpis.total_players);
  assert.ok(Array.isArray(ov.demand_validation.top_areas));
  assert.ok(ov.demand_validation.top_areas.length >= 1);
  assert.equal(typeof ov.demand_validation.skill_levels.Intermediate, 'number');
  assert.equal(typeof ov.demand_validation.estimated_entry_revenue_pkr, 'number');

  // Switch live registration mode to booking_open with max_players = 3 to test waitlist overflow
  const setRes = await fetch(`${baseUrl}/api/admin/settings`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      registration_mode: 'booking_open',
      max_players: 3,
      event_dates_label: 'Feb 12–16, 2027 · 5-Day Event'
    })
  });
  assert.equal(setRes.status, 200);
  const setOut = await setRes.json();
  assert.equal(setOut.settings.registration_mode, 'booking_open');

  // With 3 already reserved/confirmed/checked-in sample bookings, a new player auto-waitlists
  const wlRes = await fetch(`${baseUrl}/api/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Omar Farooq',
      phone: '03341122334',
      ageGroup: '25–34',
      area: 'PECHS',
      format: 'Singles',
      level: 'Advanced',
      partner: 'Not applicable',
      feeInterest: true
    })
  });
  assert.equal(wlRes.status, 201);
  const wlData = await wlRes.json();
  assert.equal(wlData.booking.booking_status, 'waitlisted');

  // PATCH booking status -> checked_in
  const patchRes = await fetch(`${baseUrl}/api/admin/bookings/${wlData.booking.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ booking_status: 'checked_in', payment_status: 'verified', admin_notes: 'Paid cash at desk' })
  });
  assert.equal(patchRes.status, 200);
  const patched = await patchRes.json();
  assert.equal(patched.booking.booking_status, 'checked_in');
  assert.equal(patched.booking.payment_status, 'verified');

  // CSV Export
  const csvRes = await fetch(`${baseUrl}/api/admin/export?type=players`, {
    headers: { Authorization: `Bearer ${authData.access_token}` }
  });
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers.get('content-type') || '', /text\/csv/);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('Booking Code,Full Name,WhatsApp'));
  assert.ok(csvText.includes('Omar Farooq'));
});

test('getBackendConfig supports modern Supabase Publishable/Secret/JWKS keys and legacy aliases', () => {
  try {
    clearSupabaseEnv();
    assert.equal(getBackendConfig().mode, 'demo_preview');

    // Partial configuration (URL only, missing secret key) -> misconfigured
    process.env.SUPABASE_URL = 'https://example-ref.supabase.co';
    assert.equal(getBackendConfig().mode, 'misconfigured');

    // Modern Supabase keys (Publishable + Secret + explicit JWKS URL)
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_demo';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_demo';
    process.env.SUPABASE_JWKS_URL = 'https://example-ref.supabase.co/auth/v1/.well-known/jwks.json';
    const modern = getBackendConfig();
    assert.equal(modern.mode, 'supabase');
    assert.equal(modern.keyFormat, 'modern');
    assert.equal(modern.supabasePublishableKey, 'sb_publishable_demo');
    assert.equal(modern.supabaseAnonKey, 'sb_publishable_demo');
    assert.equal(modern.supabaseSecretKey, 'sb_secret_demo');
    assert.equal(modern.supabaseServiceKey, 'sb_secret_demo');
    assert.equal(modern.supabaseJwksUrl, 'https://example-ref.supabase.co/auth/v1/.well-known/jwks.json');

    // Legacy Supabase keys fallback (Anon + Service Role + auto-derived JWKS URL)
    clearSupabaseEnv();
    process.env.SUPABASE_URL = 'https://example-ref.supabase.co/';
    process.env.SUPABASE_ANON_KEY = 'legacy-anon-placeholder';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'legacy-service-placeholder';
    const legacy = getBackendConfig();
    assert.equal(legacy.mode, 'supabase');
    assert.equal(legacy.keyFormat, 'legacy');
    assert.equal(legacy.supabasePublishableKey, 'legacy-anon-placeholder');
    assert.equal(legacy.supabaseSecretKey, 'legacy-service-placeholder');
    assert.equal(legacy.supabaseJwksUrl, 'https://example-ref.supabase.co/auth/v1/.well-known/jwks.json');
  } finally {
    clearSupabaseEnv();
  }
});

test('Hero rally video and poster assets serve cleanly with byte-range support', async () => {
  const posterRes = await fetch(`${baseUrl}/assets/hero-rally-poster.jpg`);
  assert.equal(posterRes.status, 200);
  assert.match(posterRes.headers.get('content-type') || '', /image\/jpeg/);

  const rangeRes = await fetch(`${baseUrl}/assets/hero-rally.mp4`, {
    headers: { Range: 'bytes=0-1023' }
  });
  assert.equal(rangeRes.status, 206);
  assert.match(rangeRes.headers.get('content-type') || '', /video\/mp4/);
  assert.match(rangeRes.headers.get('content-range') || '', /^bytes 0-1023\/\d+$/);
});
