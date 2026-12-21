// Unified data repository: Supabase Postgres (when configured) OR Preview Mode store.

import crypto from 'node:crypto';
import { getBackendConfig, getSupabaseServiceClient } from './auth.js';
import { csvEscape } from './http.js';
import { SPONSOR_TIER_CAPS } from './validation.js';

const DEFAULT_SETTINGS = {
  id: 1,
  registration_mode: 'interest',
  event_dates_label: 'Dates TBC · 5-Day Event',
  venue_name: 'Indoor Venue, Karachi (TBC)',
  entry_fee_pkr: 1000,
  winner_prize_pkr: 15000,
  max_players: 64,
  max_doubles_teams: 32,
  organizer_phone: '03161412633',
  organizer_email: 'codingwithrazi@gmail.com',
  payment_instructions:
    'Send PKR 1,000 via JazzCash, Easypaisa, or Bank Transfer and share your TXN reference on WhatsApp (03161412633) with your booking code to confirm your court slot.',
  updated_at: '2026-12-20T12:00:00.000Z'
};

function createInitialPreviewState() {
  return {
    playerSeq: 6,
    sponsorSeq: 3,
    settings: { ...DEFAULT_SETTINGS },
    bookings: [
      {
        id: '11111111-1111-4111-8111-111111111101',
        booking_code: 'KBO-P-0001',
        full_name: 'Hamza Siddiqui',
        whatsapp_phone: '+923002418811',
        email: 'hamza.siddiqui@example.com',
        age_group: '25–34',
        karachi_area: 'DHA Phase 6',
        play_format: 'Singles',
        skill_level: 'Advanced',
        partner_status: 'Not applicable',
        partner_name: null,
        partner_phone: null,
        fee_acknowledged: true,
        booking_status: 'confirmed',
        payment_status: 'verified',
        payment_method: 'easypaisa',
        payment_reference: 'EP-884210',
        admin_notes: 'Regular DHA club player. Confirmed court slot.',
        created_at: '2026-12-19T14:20:00.000Z',
        updated_at: '2026-12-20T09:10:00.000Z'
      },
      {
        id: '11111111-1111-4111-8111-111111111102',
        booking_code: 'KBO-P-0002',
        full_name: 'Ayesha Farooq',
        whatsapp_phone: '+923212894510',
        email: 'ayesha.f@example.com',
        age_group: '18–24',
        karachi_area: 'Gulshan-e-Iqbal',
        play_format: 'Doubles',
        skill_level: 'Intermediate',
        partner_status: 'Yes',
        partner_name: 'Zoya Kamran',
        partner_phone: '+923212894511',
        fee_acknowledged: true,
        booking_status: 'pending_payment',
        payment_status: 'submitted',
        payment_method: 'jazzcash',
        payment_reference: 'JC-550192',
        admin_notes: 'Screenshot received on WhatsApp — verify JazzCash ledger.',
        created_at: '2026-12-19T16:45:00.000Z',
        updated_at: '2026-12-20T08:30:00.000Z'
      },
      {
        id: '11111111-1111-4111-8111-111111111103',
        booking_code: 'KBO-P-0003',
        full_name: 'Bilal Ahmed Khan',
        whatsapp_phone: '+923332109445',
        email: null,
        age_group: '25–34',
        karachi_area: 'North Nazimabad',
        play_format: 'Either',
        skill_level: 'Intermediate',
        partner_status: 'No, help me find one',
        partner_name: null,
        partner_phone: null,
        fee_acknowledged: true,
        booking_status: 'new',
        payment_status: 'unpaid',
        payment_method: 'none',
        payment_reference: null,
        admin_notes: 'Open to doubles partner pairing.',
        created_at: '2026-12-19T18:05:00.000Z',
        updated_at: '2026-12-19T18:05:00.000Z'
      },
      {
        id: '11111111-1111-4111-8111-111111111104',
        booking_code: 'KBO-P-0004',
        full_name: 'Saad Mehmood',
        whatsapp_phone: '+923152771009',
        email: 'saad.m@example.com',
        age_group: '35–44',
        karachi_area: 'PECHS Block 2',
        play_format: 'Doubles',
        skill_level: 'Advanced',
        partner_status: 'Yes',
        partner_name: 'Tariq Nadeem',
        partner_phone: '+923152771010',
        fee_acknowledged: true,
        booking_status: 'checked_in',
        payment_status: 'verified',
        payment_method: 'bank_transfer',
        payment_reference: 'MBL-99104',
        admin_notes: 'Checked in early for seeding.',
        created_at: '2026-12-19T20:15:00.000Z',
        updated_at: '2026-12-20T10:00:00.000Z'
      },
      {
        id: '11111111-1111-4111-8111-111111111105',
        booking_code: 'KBO-P-0005',
        full_name: 'Daniyal Raza',
        whatsapp_phone: '+923452908871',
        email: null,
        age_group: '18–24',
        karachi_area: 'Clifton Block 4',
        play_format: 'Singles',
        skill_level: 'Beginner',
        partner_status: 'Not applicable',
        partner_name: null,
        partner_phone: null,
        fee_acknowledged: true,
        booking_status: 'contacted',
        payment_status: 'unpaid',
        payment_method: 'none',
        payment_reference: null,
        admin_notes: 'Sent WhatsApp schedule info.',
        created_at: '2026-12-20T07:40:00.000Z',
        updated_at: '2026-12-20T09:50:00.000Z'
      },
      {
        id: '11111111-1111-4111-8111-111111111106',
        booking_code: 'KBO-P-0006',
        full_name: 'Hira Javed',
        whatsapp_phone: '+923122334455',
        email: 'hira.javed@example.com',
        age_group: '25–34',
        karachi_area: 'Bahadurabad',
        play_format: 'Doubles',
        skill_level: 'Intermediate',
        partner_status: 'No, help me find one',
        partner_name: null,
        partner_phone: null,
        fee_acknowledged: true,
        booking_status: 'waitlisted',
        payment_status: 'unpaid',
        payment_method: 'none',
        payment_reference: null,
        admin_notes: 'Backup doubles bracket.',
        created_at: '2026-12-20T10:15:00.000Z',
        updated_at: '2026-12-20T10:15:00.000Z'
      }
    ],
    sponsors: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        reference_code: 'KBO-S-0001',
        business_name: 'SmashPoint Sports Karachi',
        contact_name: 'Kamran Qureshi',
        whatsapp_phone: '+923008219900',
        business_category: 'Sports / fitness',
        tier_selected: 'Title Partner — PKR 25,000',
        contribution_notes: 'Interested in Title Partner slot plus feather shuttlecock tubes for finals.',
        estimated_value_pkr: 25000,
        status: 'negotiating',
        admin_notes: 'Follow up with venue banner mockup.',
        created_at: '2026-12-19T15:00:00.000Z',
        updated_at: '2026-12-20T08:00:00.000Z'
      },
      {
        id: '22222222-2222-4222-8222-222222222202',
        reference_code: 'KBO-S-0002',
        business_name: 'HydroPulse Drinks',
        contact_name: 'Nadia Tariq',
        whatsapp_phone: '+923218224100',
        business_category: 'Food & beverage',
        tier_selected: 'Gold Partner — PKR 10,000',
        contribution_notes: 'PKR 10,000 + chilled electrolyte hydration station courtside.',
        estimated_value_pkr: 10000,
        status: 'confirmed',
        admin_notes: 'Confirmed Gold slot #1 of 4.',
        created_at: '2026-12-19T19:30:00.000Z',
        updated_at: '2026-12-20T10:20:00.000Z'
      },
      {
        id: '22222222-2222-4222-8222-222222222203',
        reference_code: 'KBO-S-0003',
        business_name: 'KHI Grips & Strings',
        contact_name: 'Usman Ali',
        whatsapp_phone: '+923332900112',
        business_category: 'Retail / e-commerce',
        tier_selected: 'Community Partner — PKR 5,000',
        contribution_notes: 'Overgrip vouchers and on-site racket restringing booth.',
        estimated_value_pkr: 5000,
        status: 'new',
        admin_notes: '',
        created_at: '2026-12-20T09:10:00.000Z',
        updated_at: '2026-12-20T09:10:00.000Z'
      }
    ],
    activity: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        actor_email: 'organizer-preview@karachiopen.local',
        entity_type: 'sponsor_enquiry',
        entity_id: 'KBO-S-0002',
        action: 'sponsor_confirmed',
        metadata: { business_name: 'HydroPulse Drinks', tier: 'Gold Partner — PKR 10,000' },
        created_at: '2026-12-20T10:20:00.000Z'
      },
      {
        id: '33333333-3333-4333-8333-333333333302',
        actor_email: 'organizer-preview@karachiopen.local',
        entity_type: 'player_booking',
        entity_id: 'KBO-P-0004',
        action: 'checked_in',
        metadata: { full_name: 'Saad Mehmood' },
        created_at: '2026-12-20T10:00:00.000Z'
      }
    ]
  };
}

// Keep preview state alive across hot requests within the same serverless worker
const globalKey = '__KBO_PREVIEW_STORE_V1__';
function getPreviewStore() {
  if (!globalThis[globalKey]) {
    globalThis[globalKey] = createInitialPreviewState();
  }
  return globalThis[globalKey];
}

export function resetPreviewStoreForTests() {
  globalThis[globalKey] = createInitialPreviewState();
}

const SPONSOR_DEMAND_TARGET = 5;

function normalizeAreaLabel(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Other Karachi';
  const lower = cleaned.toLowerCase();
  if (/\bdha\b|defence/.test(lower)) return 'DHA';
  if (/clifton/.test(lower)) return 'Clifton';
  if (/gulshan/.test(lower)) return 'Gulshan-e-Iqbal';
  if (/johar|jauhar/.test(lower)) return 'Gulistan-e-Johar';
  if (/pechs/.test(lower)) return 'PECHS';
  if (/north\s*nazimabad/.test(lower)) return 'North Nazimabad';
  if (/nazimabad/.test(lower)) return 'Nazimabad';
  if (/bahadurabad/.test(lower)) return 'Bahadurabad';
  if (/fb\s*area|federal\s*b/.test(lower)) return 'FB Area';
  if (/scheme\s*33/.test(lower)) return 'Scheme 33';
  if (/karsaz/.test(lower)) return 'Karsaz';
  if (/malir/.test(lower)) return 'Malir';
  if (/korangi/.test(lower)) return 'Korangi';
  if (/saddar/.test(lower)) return 'Saddar';
  if (/shahrah|sharea/.test(lower)) return 'Shahrah-e-Faisal';
  if (/askari/.test(lower)) return 'Askari';
  return cleaned.slice(0, 32);
}

function summarizeTopAreas(bookings, limit = 6) {
  const map = new Map();
  for (const b of bookings) {
    const label = normalizeAreaLabel(b.karachi_area);
    map.set(label, (map.get(label) || 0) + 1);
  }
  const total = bookings.length || 1;
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([area, count]) => ({
      area,
      count,
      pct: Math.round((count / total) * 100)
    }));
}

function summarizeSponsorTiers(sponsors) {
  const confirmedByTier = {
    'Title Partner': 0,
    'Gold Partner': 0,
    'Community Partner': 0,
    'Supporting Partner': 0
  };
  for (const s of sponsors) {
    if (s.status !== 'confirmed') continue;
    for (const key of Object.keys(confirmedByTier)) {
      if (String(s.tier_selected || '').startsWith(key)) {
        confirmedByTier[key] += 1;
      }
    }
  }
  return Object.entries(SPONSOR_TIER_CAPS).map(([tier, cap]) => ({
    tier,
    cap,
    confirmed: confirmedByTier[tier] || 0,
    remaining: Math.max(0, cap - (confirmedByTier[tier] || 0))
  }));
}

function computeAvailability(settings, bookings, sponsors) {
  const active = bookings.filter(b => b.booking_status !== 'cancelled');
  const activeSponsors = sponsors.filter(s => s.status !== 'declined');
  const confirmedCount = active.filter(b =>
    ['confirmed', 'checked_in'].includes(b.booking_status)
  ).length;
  const reservedCount = active.filter(b =>
    ['pending_payment', 'confirmed', 'checked_in'].includes(b.booking_status)
  ).length;
  const waitlistedCount = active.filter(b => b.booking_status === 'waitlisted').length;
  const remainingPlayers = Math.max(0, settings.max_players - reservedCount);

  const formats = {
    Singles: active.filter(b => b.play_format === 'Singles').length,
    Doubles: active.filter(b => b.play_format === 'Doubles').length,
    Either: active.filter(b => b.play_format === 'Either').length
  };

  const playerProgressPct = Math.min(
    100,
    Math.round((active.length / Math.max(1, settings.max_players)) * 100)
  );

  return {
    settings: {
      registration_mode: settings.registration_mode,
      event_dates_label: settings.event_dates_label,
      venue_name: settings.venue_name,
      entry_fee_pkr: settings.entry_fee_pkr,
      winner_prize_pkr: settings.winner_prize_pkr,
      max_players: settings.max_players,
      max_doubles_teams: settings.max_doubles_teams,
      organizer_phone: settings.organizer_phone,
      organizer_email: settings.organizer_email,
      payment_instructions: settings.payment_instructions
    },
    counts: {
      total_interest_and_bookings: active.length,
      reserved_slots: reservedCount,
      confirmed_players: confirmedCount,
      waitlisted_players: waitlistedCount,
      remaining_slots: remainingPlayers,
      is_full: remainingPlayers === 0
    },
    demand: {
      player_count: active.length,
      player_target: settings.max_players,
      player_progress_pct: playerProgressPct,
      sponsor_interest_count: activeSponsors.length,
      sponsor_target: SPONSOR_DEMAND_TARGET,
      formats,
      top_areas: summarizeTopAreas(active, 5)
    },
    sponsor_tiers: summarizeSponsorTiers(sponsors)
  };
}

export async function getHealth() {
  const cfg = getBackendConfig();
  if (cfg.misconfigured) {
    return {
      ok: false,
      mode: 'misconfigured',
      supabaseConfigured: false,
      publishableKeyConfigured: Boolean(cfg.supabasePublishableKey),
      secretKeyConfigured: Boolean(cfg.supabaseSecretKey),
      jwksConfigured: Boolean(cfg.supabaseJwksUrl),
      databaseReachable: false,
      message: 'Set both SUPABASE_URL and SUPABASE_SECRET_KEY (or legacy SUPABASE_SERVICE_ROLE_KEY) in environment variables.'
    };
  }
  if (cfg.mode === 'demo_preview') {
    return {
      ok: true,
      mode: 'demo_preview',
      supabaseConfigured: false,
      databaseReachable: true,
      emailAlertsConfigured: Boolean(process.env.RESEND_API_KEY && process.env.ORGANIZER_ALERT_EMAIL),
      timestamp: new Date().toISOString()
    };
  }

  const supabase = getSupabaseServiceClient();
  const { error } = await supabase.from('event_settings').select('id').eq('id', 1).maybeSingle();
  return {
    ok: !error,
    mode: 'supabase',
    supabaseConfigured: true,
    keyFormat: cfg.keyFormat,
    publishableKeyConfigured: Boolean(cfg.supabasePublishableKey),
    secretKeyConfigured: Boolean(cfg.supabaseSecretKey),
    jwksConfigured: Boolean(cfg.supabaseJwksUrl),
    databaseReachable: !error,
    emailAlertsConfigured: Boolean(process.env.RESEND_API_KEY && process.env.ORGANIZER_ALERT_EMAIL),
    timestamp: new Date().toISOString()
  };
}

export async function getPublicAvailability() {
  const cfg = getBackendConfig();
  if (cfg.misconfigured) {
    const err = new Error('Supabase configuration incomplete.');
    err.statusCode = 503;
    throw err;
  }

  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    return {
      mode: 'demo_preview',
      ...computeAvailability(store.settings, store.bookings, store.sponsors)
    };
  }

  const supabase = getSupabaseServiceClient();
  const [settingsRes, bookingsRes, sponsorsRes] = await Promise.all([
    supabase.from('event_settings').select('*').eq('id', 1).single(),
    supabase.from('player_bookings').select('booking_status, play_format, karachi_area'),
    supabase.from('sponsor_enquiries').select('tier_selected, status')
  ]);

  if (settingsRes.error) throw new Error('Unable to load event settings from Supabase.');
  if (bookingsRes.error) throw new Error('Unable to load availability counts from Supabase.');
  if (sponsorsRes.error) throw new Error('Unable to load sponsor slot availability from Supabase.');

  return {
    mode: 'supabase',
    ...computeAvailability(settingsRes.data, bookingsRes.data || [], sponsorsRes.data || [])
  };
}

export async function createPlayerBooking(data) {
  const cfg = getBackendConfig();
  if (cfg.misconfigured) {
    const err = new Error('Supabase configuration incomplete.');
    err.statusCode = 503;
    throw err;
  }

  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    const { settings } = store;

    if (settings.registration_mode === 'closed') {
      const err = new Error('Registration is currently closed. Please contact the organizer on WhatsApp.');
      err.statusCode = 409;
      err.code = 'REGISTRATION_CLOSED';
      throw err;
    }

    const existing = store.bookings.find(
      b =>
        b.whatsapp_phone === data.whatsapp_phone &&
        b.play_format === data.play_format &&
        b.booking_status !== 'cancelled'
    );
    if (existing) {
      const err = new Error(
        `This WhatsApp number already has an active ${data.play_format} entry (${existing.booking_code}). Message the organizer if you need to update it.`
      );
      err.statusCode = 409;
      err.code = 'DUPLICATE_BOOKING';
      err.existingCode = existing.booking_code;
      throw err;
    }

    const reservedCount = store.bookings.filter(b =>
      ['pending_payment', 'confirmed', 'checked_in'].includes(b.booking_status)
    ).length;

    let bookingStatus = 'new';
    let paymentStatus = 'unpaid';
    if (settings.registration_mode === 'interest') {
      bookingStatus = 'new';
    } else if (settings.registration_mode === 'waitlist_only' || reservedCount >= settings.max_players) {
      bookingStatus = 'waitlisted';
    } else {
      bookingStatus = 'pending_payment';
      paymentStatus = data.payment_reference ? 'submitted' : 'unpaid';
    }

    store.playerSeq += 1;
    const code = `KBO-P-${String(store.playerSeq).padStart(4, '0')}`;
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      booking_code: code,
      ...data,
      booking_status: bookingStatus,
      payment_status: paymentStatus,
      admin_notes: '',
      created_at: now,
      updated_at: now
    };
    store.bookings.unshift(record);
    return { mode: 'demo_preview', booking: record, settings };
  }

  const supabase = getSupabaseServiceClient();
  const { data: created, error } = await supabase.rpc('create_player_booking', {
    p_full_name: data.full_name,
    p_whatsapp_phone: data.whatsapp_phone,
    p_email: data.email,
    p_age_group: data.age_group,
    p_karachi_area: data.karachi_area,
    p_play_format: data.play_format,
    p_skill_level: data.skill_level,
    p_partner_status: data.partner_status,
    p_partner_name: data.partner_name,
    p_partner_phone: data.partner_phone,
    p_fee_acknowledged: data.fee_acknowledged,
    p_payment_method: data.payment_method,
    p_payment_reference: data.payment_reference
  });

  if (error) {
    const msg = error.message || '';
    if (msg.includes('REGISTRATION_CLOSED')) {
      const err = new Error('Registration is currently closed. Please contact the organizer on WhatsApp.');
      err.statusCode = 409;
      err.code = 'REGISTRATION_CLOSED';
      throw err;
    }
    if (msg.includes('DUPLICATE_BOOKING:')) {
      const code = msg.split('DUPLICATE_BOOKING:')[1]?.trim() || '';
      const err = new Error(
        `This WhatsApp number already has an active ${data.play_format} entry${code ? ` (${code})` : ''}. Message the organizer if you need to update it.`
      );
      err.statusCode = 409;
      err.code = 'DUPLICATE_BOOKING';
      err.existingCode = code;
      throw err;
    }
    throw new Error('Could not save your booking right now. Please try again.');
  }

  const { data: settings } = await supabase.from('event_settings').select('*').eq('id', 1).single();
  return { mode: 'supabase', booking: created, settings: settings || DEFAULT_SETTINGS };
}

export async function createSponsorEnquiry(data) {
  const cfg = getBackendConfig();
  if (cfg.misconfigured) {
    const err = new Error('Supabase configuration incomplete.');
    err.statusCode = 503;
    throw err;
  }

  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    store.sponsorSeq += 1;
    const code = `KBO-S-${String(store.sponsorSeq).padStart(4, '0')}`;
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      reference_code: code,
      ...data,
      status: 'new',
      admin_notes: '',
      created_at: now,
      updated_at: now
    };
    store.sponsors.unshift(record);
    return { mode: 'demo_preview', sponsor: record, settings: store.settings };
  }

  const supabase = getSupabaseServiceClient();
  const { data: created, error } = await supabase.rpc('create_sponsor_enquiry', {
    p_business_name: data.business_name,
    p_contact_name: data.contact_name,
    p_whatsapp_phone: data.whatsapp_phone,
    p_business_category: data.business_category,
    p_tier_selected: data.tier_selected,
    p_contribution_notes: data.contribution_notes,
    p_estimated_value_pkr: data.estimated_value_pkr
  });

  if (error) {
    throw new Error('Could not save your sponsorship enquiry right now. Please try again.');
  }

  const { data: settings } = await supabase.from('event_settings').select('*').eq('id', 1).single();
  return { mode: 'supabase', sponsor: created, settings: settings || DEFAULT_SETTINGS };
}

export async function getAdminOverview() {
  const cfg = getBackendConfig();
  let settings;
  let bookings;
  let sponsors;
  let activity;

  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    settings = store.settings;
    bookings = store.bookings;
    sponsors = store.sponsors;
    activity = store.activity.slice(0, 12);
  } else {
    const supabase = getSupabaseServiceClient();
    const [sRes, bRes, spRes, aRes] = await Promise.all([
      supabase.from('event_settings').select('*').eq('id', 1).single(),
      supabase.from('player_bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('sponsor_enquiries').select('*').order('created_at', { ascending: false }),
      supabase.from('admin_activity_log').select('*').order('created_at', { ascending: false }).limit(12)
    ]);
    if (sRes.error || bRes.error || spRes.error) {
      throw new Error('Failed to load overview metrics from Supabase.');
    }
    settings = sRes.data;
    bookings = bRes.data || [];
    sponsors = spRes.data || [];
    activity = aRes.data || [];
  }

  const activeBookings = bookings.filter(b => b.booking_status !== 'cancelled');
  const confirmed = activeBookings.filter(b => ['confirmed', 'checked_in'].includes(b.booking_status)).length;
  const checkedIn = activeBookings.filter(b => b.booking_status === 'checked_in').length;
  const pendingPayment = activeBookings.filter(b => b.booking_status === 'pending_payment').length;
  const waitlisted = activeBookings.filter(b => b.booking_status === 'waitlisted').length;
  const newInterest = activeBookings.filter(b => b.booking_status === 'new').length;
  const verifiedFeesPkr = activeBookings
    .filter(b => b.payment_status === 'verified')
    .length * (settings.entry_fee_pkr || 0);

  const formats = {
    Singles: activeBookings.filter(b => b.play_format === 'Singles').length,
    Doubles: activeBookings.filter(b => b.play_format === 'Doubles').length,
    Either: activeBookings.filter(b => b.play_format === 'Either').length
  };

  const activeSponsors = sponsors.filter(s => s.status !== 'declined');
  const sponsorPipelinePkr = activeSponsors.reduce((acc, s) => acc + (Number(s.estimated_value_pkr) || 0), 0);
  const sponsorConfirmedPkr = sponsors
    .filter(s => s.status === 'confirmed')
    .reduce((acc, s) => acc + (Number(s.estimated_value_pkr) || 0), 0);

  const playerGoalPct = Math.min(100, Math.round((activeBookings.length / Math.max(1, settings.max_players)) * 100));
  const sponsorGoalPkr = Math.max(25000, (settings.winner_prize_pkr || 15000) * 2);
  const sponsorCoveragePct = Math.min(100, Math.round((sponsorPipelinePkr / Math.max(1, sponsorGoalPkr)) * 100));
  const estimatedEntryRevenuePkr = activeBookings.length * (settings.entry_fee_pkr || 0);
  const feeAcknowledgedCount = activeBookings.filter(b => b.fee_acknowledged).length;
  const needsPartnerCount = activeBookings.filter(b => b.partner_status === 'No, help me find one').length;

  const skillLevels = {
    Beginner: activeBookings.filter(b => b.skill_level === 'Beginner').length,
    Intermediate: activeBookings.filter(b => b.skill_level === 'Intermediate').length,
    Advanced: activeBookings.filter(b => b.skill_level === 'Advanced').length
  };

  const ageGroups = {
    'Under 18': activeBookings.filter(b => b.age_group === 'Under 18').length,
    '18–24': activeBookings.filter(b => b.age_group === '18–24').length,
    '25–34': activeBookings.filter(b => b.age_group === '25–34').length,
    '35–44': activeBookings.filter(b => b.age_group === '35–44').length,
    '45+': activeBookings.filter(b => b.age_group === '45+').length
  };

  const sponsorCategoryMap = new Map();
  for (const s of activeSponsors) {
    const cat = s.business_category || 'Other';
    const curr = sponsorCategoryMap.get(cat) || { category: cat, count: 0, pipeline_pkr: 0 };
    curr.count += 1;
    curr.pipeline_pkr += Number(s.estimated_value_pkr) || 0;
    sponsorCategoryMap.set(cat, curr);
  }
  const sponsorCategories = [...sponsorCategoryMap.values()]
    .sort((a, b) => b.pipeline_pkr - a.pipeline_pkr || b.count - a.count)
    .slice(0, 6);

  const topAreas = summarizeTopAreas(activeBookings, 8);
  const topAreaLead = topAreas[0]?.area || 'Karachi';

  let verdict = 'collecting_demand';
  let verdictLabel = 'COLLECTING DEMAND';
  let verdictSummary =
    'Keep sharing the zero-payment demand link in Karachi badminton groups and with local brands before locking a venue deposit.';
  if (
    playerGoalPct >= 100 ||
    (playerGoalPct >= 80 && (sponsorPipelinePkr >= sponsorGoalPkr || activeSponsors.length >= 3))
  ) {
    verdict = 'ready_to_launch';
    verdictLabel = 'READY TO LAUNCH';
    verdictSummary = `Strong player and sponsor validation. Lock an indoor court near ${topAreaLead} and switch Registration Mode to Booking Open.`;
  } else if (playerGoalPct >= 40 || activeSponsors.length >= 2 || sponsorPipelinePkr >= 15000) {
    verdict = 'promising_traction';
    verdictLabel = 'PROMISING TRACTION';
    verdictSummary = `Real early pull (${activeBookings.length}/${settings.max_players} players, ${activeSponsors.length} brands). Push WhatsApp club shares around ${topAreaLead} to hit launch threshold.`;
  }

  return {
    mode: cfg.mode,
    settings,
    kpis: {
      total_players: activeBookings.length,
      confirmed_players: confirmed,
      checked_in_players: checkedIn,
      pending_payment: pendingPayment,
      waitlisted_players: waitlisted,
      new_leads: newInterest,
      max_players: settings.max_players,
      remaining_slots: Math.max(0, settings.max_players - (confirmed + pendingPayment)),
      verified_entry_fees_pkr: verifiedFeesPkr,
      total_sponsors: activeSponsors.length,
      sponsor_pipeline_pkr: sponsorPipelinePkr,
      sponsor_confirmed_pkr: sponsorConfirmedPkr
    },
    demand_validation: {
      verdict,
      verdict_label: verdictLabel,
      verdict_summary: verdictSummary,
      player_count: activeBookings.length,
      player_target: settings.max_players,
      player_goal_pct: playerGoalPct,
      estimated_entry_revenue_pkr: estimatedEntryRevenuePkr,
      sponsor_interest_count: activeSponsors.length,
      sponsor_target: SPONSOR_DEMAND_TARGET,
      sponsor_goal_pkr: sponsorGoalPkr,
      sponsor_pipeline_pkr: sponsorPipelinePkr,
      sponsor_coverage_pct: sponsorCoveragePct,
      fee_acknowledged_count: feeAcknowledgedCount,
      needs_partner_count: needsPartnerCount,
      skill_levels: skillLevels,
      age_groups: ageGroups,
      top_areas: topAreas,
      sponsor_categories: sponsorCategories
    },
    formats,
    sponsor_tiers: summarizeSponsorTiers(sponsors),
    recent_bookings: bookings.slice(0, 6),
    recent_sponsors: sponsors.slice(0, 4),
    recent_activity: activity
  };
}

export async function listBookings({ status = '', paymentStatus = '', format = '', q = '' } = {}) {
  const cfg = getBackendConfig();
  let rows = [];

  if (cfg.mode === 'demo_preview') {
    rows = [...getPreviewStore().bookings];
  } else {
    const supabase = getSupabaseServiceClient();
    const { data, error } = await supabase
      .from('player_bookings')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error('Failed to load player bookings.');
    rows = data || [];
  }

  const needle = q.trim().toLowerCase();
  const filtered = rows.filter(r => {
    if (status && status !== 'all' && r.booking_status !== status) return false;
    if (paymentStatus && paymentStatus !== 'all' && r.payment_status !== paymentStatus) return false;
    if (format && format !== 'all' && r.play_format !== format) return false;
    if (needle) {
      const hay = [
        r.booking_code,
        r.full_name,
        r.whatsapp_phone,
        r.karachi_area,
        r.partner_name,
        r.payment_reference
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  return { mode: cfg.mode, bookings: filtered, total: filtered.length };
}

async function logActivity(actorEmail, entityType, entityId, action, metadata = {}) {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    getPreviewStore().activity.unshift({
      id: crypto.randomUUID(),
      actor_email: actorEmail,
      entity_type: entityType,
      entity_id: String(entityId),
      action,
      metadata,
      created_at: new Date().toISOString()
    });
    return;
  }
  const supabase = getSupabaseServiceClient();
  await supabase.from('admin_activity_log').insert({
    actor_email: actorEmail,
    entity_type: entityType,
    entity_id: String(entityId),
    action,
    metadata
  });
}

export async function updateBooking(id, patch, actorEmail) {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    const idx = store.bookings.findIndex(b => b.id === id);
    if (idx === -1) {
      const err = new Error('Booking not found.');
      err.statusCode = 404;
      throw err;
    }
    const updated = {
      ...store.bookings[idx],
      ...patch,
      updated_at: new Date().toISOString()
    };
    store.bookings[idx] = updated;
    await logActivity(actorEmail, 'player_booking', updated.booking_code, 'booking_updated', patch);
    return { mode: 'demo_preview', booking: updated };
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase
    .from('player_bookings')
    .update(patch)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) throw new Error('Failed to update player booking.');
  if (!data) {
    const err = new Error('Booking not found.');
    err.statusCode = 404;
    throw err;
  }
  await logActivity(actorEmail, 'player_booking', data.booking_code, 'booking_updated', patch);
  return { mode: 'supabase', booking: data };
}

export async function deleteBooking(id, actorEmail) {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    const idx = store.bookings.findIndex(b => b.id === id);
    if (idx === -1) {
      const err = new Error('Booking not found.');
      err.statusCode = 404;
      throw err;
    }
    const [removed] = store.bookings.splice(idx, 1);
    await logActivity(actorEmail, 'player_booking', removed.booking_code, 'booking_deleted', {
      full_name: removed.full_name
    });
    return { mode: 'demo_preview', deletedId: id };
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase
    .from('player_bookings')
    .delete()
    .eq('id', id)
    .select('id, booking_code, full_name')
    .maybeSingle();

  if (error) throw new Error('Failed to delete booking.');
  if (!data) {
    const err = new Error('Booking not found.');
    err.statusCode = 404;
    throw err;
  }
  await logActivity(actorEmail, 'player_booking', data.booking_code, 'booking_deleted', {
    full_name: data.full_name
  });
  return { mode: 'supabase', deletedId: id };
}

export async function listSponsors({ status = '', tier = '', q = '' } = {}) {
  const cfg = getBackendConfig();
  let rows = [];

  if (cfg.mode === 'demo_preview') {
    rows = [...getPreviewStore().sponsors];
  } else {
    const supabase = getSupabaseServiceClient();
    const { data, error } = await supabase
      .from('sponsor_enquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error('Failed to load sponsor enquiries.');
    rows = data || [];
  }

  const needle = q.trim().toLowerCase();
  const filtered = rows.filter(r => {
    if (status && status !== 'all' && r.status !== status) return false;
    if (tier && tier !== 'all' && !String(r.tier_selected || '').toLowerCase().startsWith(tier.toLowerCase())) {
      return false;
    }
    if (needle) {
      const hay = [
        r.reference_code,
        r.business_name,
        r.contact_name,
        r.whatsapp_phone,
        r.business_category,
        r.tier_selected
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  return {
    mode: cfg.mode,
    sponsors: filtered,
    total: filtered.length,
    sponsor_tiers: summarizeSponsorTiers(rows)
  };
}

export async function updateSponsor(id, patch, actorEmail) {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    const idx = store.sponsors.findIndex(s => s.id === id);
    if (idx === -1) {
      const err = new Error('Sponsor enquiry not found.');
      err.statusCode = 404;
      throw err;
    }
    const updated = {
      ...store.sponsors[idx],
      ...patch,
      updated_at: new Date().toISOString()
    };
    store.sponsors[idx] = updated;
    await logActivity(actorEmail, 'sponsor_enquiry', updated.reference_code, 'sponsor_updated', patch);
    return { mode: 'demo_preview', sponsor: updated };
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase
    .from('sponsor_enquiries')
    .update(patch)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) throw new Error('Failed to update sponsor enquiry.');
  if (!data) {
    const err = new Error('Sponsor enquiry not found.');
    err.statusCode = 404;
    throw err;
  }
  await logActivity(actorEmail, 'sponsor_enquiry', data.reference_code, 'sponsor_updated', patch);
  return { mode: 'supabase', sponsor: data };
}

export async function deleteSponsor(id, actorEmail) {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    const idx = store.sponsors.findIndex(s => s.id === id);
    if (idx === -1) {
      const err = new Error('Sponsor enquiry not found.');
      err.statusCode = 404;
      throw err;
    }
    const [removed] = store.sponsors.splice(idx, 1);
    await logActivity(actorEmail, 'sponsor_enquiry', removed.reference_code, 'sponsor_deleted', {
      business_name: removed.business_name
    });
    return { mode: 'demo_preview', deletedId: id };
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase
    .from('sponsor_enquiries')
    .delete()
    .eq('id', id)
    .select('id, reference_code, business_name')
    .maybeSingle();

  if (error) throw new Error('Failed to delete sponsor enquiry.');
  if (!data) {
    const err = new Error('Sponsor enquiry not found.');
    err.statusCode = 404;
    throw err;
  }
  await logActivity(actorEmail, 'sponsor_enquiry', data.reference_code, 'sponsor_deleted', {
    business_name: data.business_name
  });
  return { mode: 'supabase', deletedId: id };
}

export async function getSettings() {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    return { mode: 'demo_preview', settings: { ...getPreviewStore().settings } };
  }
  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase.from('event_settings').select('*').eq('id', 1).single();
  if (error) throw new Error('Failed to load event settings.');
  return { mode: 'supabase', settings: data };
}

export async function updateSettings(patch, actorEmail) {
  const cfg = getBackendConfig();
  if (cfg.mode === 'demo_preview') {
    const store = getPreviewStore();
    store.settings = {
      ...store.settings,
      ...patch,
      updated_at: new Date().toISOString()
    };
    await logActivity(actorEmail, 'event_settings', '1', 'settings_updated', patch);
    return { mode: 'demo_preview', settings: { ...store.settings } };
  }

  const supabase = getSupabaseServiceClient();
  const { data, error } = await supabase
    .from('event_settings')
    .update(patch)
    .eq('id', 1)
    .select('*')
    .single();
  if (error) throw new Error('Failed to update event settings.');
  await logActivity(actorEmail, 'event_settings', '1', 'settings_updated', patch);
  return { mode: 'supabase', settings: data };
}

export async function exportCsv(type) {
  if (type === 'sponsors') {
    const { sponsors } = await listSponsors();
    const headers = [
      'Reference Code',
      'Business Name',
      'Contact Person',
      'WhatsApp',
      'Category',
      'Tier Selected',
      'Estimated Value (PKR)',
      'Status',
      'Contribution Notes',
      'Admin Notes',
      'Created At'
    ];
    const lines = [headers.map(csvEscape).join(',')];
    for (const s of sponsors) {
      lines.push(
        [
          s.reference_code,
          s.business_name,
          s.contact_name,
          s.whatsapp_phone,
          s.business_category,
          s.tier_selected,
          s.estimated_value_pkr,
          s.status,
          s.contribution_notes,
          s.admin_notes,
          s.created_at
        ]
          .map(csvEscape)
          .join(',')
      );
    }
    return { filename: 'karachi-open-sponsors.csv', csv: '\uFEFF' + lines.join('\r\n') };
  }

  const { bookings } = await listBookings();
  const headers = [
    'Booking Code',
    'Full Name',
    'WhatsApp',
    'Email',
    'Age Group',
    'Karachi Area',
    'Format',
    'Skill Level',
    'Partner Status',
    'Partner Name',
    'Partner WhatsApp',
    'Booking Status',
    'Payment Status',
    'Payment Method',
    'Payment Reference',
    'Admin Notes',
    'Created At'
  ];
  const lines = [headers.map(csvEscape).join(',')];
  for (const b of bookings) {
    lines.push(
      [
        b.booking_code,
        b.full_name,
        b.whatsapp_phone,
        b.email || '',
        b.age_group,
        b.karachi_area,
        b.play_format,
        b.skill_level,
        b.partner_status,
        b.partner_name || '',
        b.partner_phone || '',
        b.booking_status,
        b.payment_status,
        b.payment_method,
        b.payment_reference || '',
        b.admin_notes || '',
        b.created_at
      ]
        .map(csvEscape)
        .join(',')
    );
  }
  return { filename: 'karachi-open-players.csv', csv: '\uFEFF' + lines.join('\r\n') };
}
