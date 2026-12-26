const STORAGE_TOKEN_KEY = 'kbo_admin_token_v1';

const state = {
  token: sessionStorage.getItem(STORAGE_TOKEN_KEY) || '',
  mode: 'demo_preview',
  activeView: 'overview',
  overview: null,
  bookings: [],
  sponsors: [],
  settings: null,
  playerFilters: { q: '', status: 'all', format: 'all' },
  sponsorFilters: { q: '', status: 'all', tier: 'all' }
};

const el = {
  authScreen: document.getElementById('auth-screen'),
  appShell: document.getElementById('app-shell'),
  authModeBadge: document.getElementById('auth-mode-badge'),
  appModeBadge: document.getElementById('app-mode-badge'),
  supabaseLoginForm: document.getElementById('supabase-login-form'),
  previewLoginBox: document.getElementById('preview-login-box'),
  enterPreviewBtn: document.getElementById('enter-preview-btn'),
  authError: document.getElementById('auth-error'),
  previewStrip: document.getElementById('preview-strip'),
  toast: document.getElementById('toast')
};

let toastTimer;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.toast.classList.remove('show'), 3600);
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPkr(num) {
  return `PKR ${Number(num || 0).toLocaleString('en-PK')}`;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

function toWaNumber(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function labelStatus(s) {
  return String(s || '').replace(/_/g, ' ');
}

async function apiFetch(path, options = {}) {
  const headers = {
    ...(options.headers || {})
  };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(path, { ...options, headers, cache: 'no-store' });
  if (res.status === 401 && path !== '/api/admin/auth') {
    signOut(false);
    throw new Error('Session expired. Please sign in again.');
  }
  return res;
}

function setModeBadges(mode) {
  state.mode = mode;
  const isLive = mode === 'supabase';
  const text = isLive ? 'LIVE SUPABASE' : 'PREVIEW MODE';
  [el.authModeBadge, el.appModeBadge].forEach(node => {
    node.textContent = text;
    node.classList.toggle('is-live', isLive);
  });
  el.previewStrip.hidden = isLive;

  const statusLabel = document.getElementById('supabase-status-label');
  const statusDesc = document.getElementById('supabase-status-desc');
  if (statusLabel && statusDesc) {
    statusLabel.textContent = isLive ? 'Connected (Live Postgres)' : 'Preview Mode';
    statusDesc.textContent = isLive
      ? 'Connected to live Supabase Postgres and Supabase Auth. All changes sync immediately across devices.'
      : 'Your SQL migration, RLS policies, and serverless API routes are ready. Complete these 3 steps whenever you want to switch from Preview Mode to live Supabase Postgres:';
  }
}

function switchView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll('.view-panel').forEach(p => p.classList.toggle('active', p.id === `view-${viewName}`));
  document.querySelectorAll('[data-view]').forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewName));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function signOut(notify = true) {
  state.token = '';
  sessionStorage.removeItem(STORAGE_TOKEN_KEY);
  el.appShell.hidden = true;
  el.authScreen.hidden = false;
  if (notify) showToast('Signed out of Admin Panel.');
}

async function initAuthGate() {
  try {
    const res = await fetch('/api/admin/auth', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      el.authError.textContent = data.error || 'Admin service unavailable.';
      el.authError.hidden = false;
      return;
    }
    setModeBadges(data.mode);
    if (data.mode === 'supabase') {
      el.supabaseLoginForm.hidden = false;
      el.previewLoginBox.hidden = true;
    } else {
      el.supabaseLoginForm.hidden = true;
      el.previewLoginBox.hidden = false;
    }

    if (state.token) {
      await enterDashboard();
    }
  } catch {
    el.authError.textContent = 'Unable to reach admin API. Please refresh.';
    el.authError.hidden = false;
  }
}

el.supabaseLoginForm.addEventListener('submit', async event => {
  event.preventDefault();
  el.authError.hidden = true;
  const btn = document.getElementById('login-submit-btn');
  const fd = new FormData(el.supabaseLoginForm);
  btn.disabled = true;
  try {
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      el.authError.textContent = data.error || 'Sign-in failed.';
      el.authError.hidden = false;
      return;
    }
    state.token = data.access_token;
    sessionStorage.setItem(STORAGE_TOKEN_KEY, state.token);
    await enterDashboard();
  } catch {
    el.authError.textContent = 'Network error during sign-in.';
    el.authError.hidden = false;
  } finally {
    btn.disabled = false;
  }
});

el.enterPreviewBtn.addEventListener('click', async () => {
  el.authError.hidden = true;
  el.enterPreviewBtn.disabled = true;
  try {
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'preview' })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      el.authError.textContent = data.error || 'Could not start preview session.';
      el.authError.hidden = false;
      return;
    }
    state.token = data.access_token;
    sessionStorage.setItem(STORAGE_TOKEN_KEY, state.token);
    await enterDashboard();
  } catch {
    el.authError.textContent = 'Network error starting preview console.';
    el.authError.hidden = false;
  } finally {
    el.enterPreviewBtn.disabled = false;
  }
});

async function enterDashboard() {
  try {
    await refreshAll();
    el.authScreen.hidden = true;
    el.appShell.hidden = false;
  } catch (err) {
    el.authError.textContent = err.message || 'Unable to load admin data.';
    el.authError.hidden = false;
  }
}

async function refreshAll() {
  const [ovRes, bkRes, spRes, stRes] = await Promise.all([
    apiFetch('/api/admin/overview'),
    apiFetch(buildBookingsUrl()),
    apiFetch(buildSponsorsUrl()),
    apiFetch('/api/admin/settings')
  ]);

  const [ov, bk, sp, st] = await Promise.all([ovRes.json(), bkRes.json(), spRes.json(), stRes.json()]);
  if (!ov.ok) throw new Error(ov.error || 'Failed to load overview.');

  setModeBadges(ov.mode);
  state.overview = ov;
  state.bookings = bk.ok ? bk.bookings : [];
  state.sponsors = sp.ok ? sp.sponsors : [];
  state.settings = st.ok ? st.settings : ov.settings;

  renderOverview();
  renderPlayers();
  renderSponsors();
  renderSettingsForm();
}

function buildBookingsUrl() {
  const p = new URLSearchParams();
  if (state.playerFilters.status !== 'all') p.set('status', state.playerFilters.status);
  if (state.playerFilters.format !== 'all') p.set('format', state.playerFilters.format);
  if (state.playerFilters.q.trim()) p.set('q', state.playerFilters.q.trim());
  const qs = p.toString();
  return `/api/admin/bookings${qs ? `?${qs}` : ''}`;
}

function buildSponsorsUrl() {
  const p = new URLSearchParams();
  if (state.sponsorFilters.status !== 'all') p.set('status', state.sponsorFilters.status);
  if (state.sponsorFilters.tier !== 'all') p.set('tier', state.sponsorFilters.tier);
  if (state.sponsorFilters.q.trim()) p.set('q', state.sponsorFilters.q.trim());
  const qs = p.toString();
  return `/api/admin/sponsors${qs ? `?${qs}` : ''}`;
}

function renderOverview() {
  const ov = state.overview;
  if (!ov) return;
  const k = ov.kpis;
  const s = ov.settings;

  document.getElementById('nav-count-players').textContent = String(k.total_players);
  document.getElementById('nav-count-sponsors').textContent = String(k.total_sponsors);

  document.getElementById('overview-reg-mode').textContent = `MODE: ${labelStatus(s.registration_mode).toUpperCase()}`;
  document.getElementById('kpi-total-players').textContent = String(k.total_players);
  document.getElementById('kpi-new-leads').textContent = `${k.new_leads} new · ${k.waitlisted_players} waitlisted`;
  document.getElementById('kpi-confirmed').textContent = `${k.confirmed_players} / ${k.max_players}`;
  document.getElementById('kpi-checked-in').textContent = `${k.checked_in_players} checked in courtside`;
  document.getElementById('kpi-pending').textContent = String(k.pending_payment);
  document.getElementById('kpi-verified-fees').textContent = `${formatPkr(k.verified_entry_fees_pkr)} verified fees`;
  document.getElementById('kpi-sponsor-pipeline').textContent = formatPkr(k.sponsor_pipeline_pkr);
  document.getElementById('kpi-sponsor-confirmed').textContent = `${formatPkr(k.sponsor_confirmed_pkr)} confirmed`;

  const reserved = k.confirmed_players + k.pending_payment;
  const pct = Math.min(100, Math.round((reserved / Math.max(1, k.max_players)) * 100));
  document.getElementById('overview-meter-fill').style.width = `${pct}%`;
  document.getElementById('capacity-summary-label').textContent = `${k.remaining_slots} of ${k.max_players} slots open`;

  document.getElementById('fmt-singles').textContent = String(ov.formats.Singles || 0);
  document.getElementById('fmt-doubles').textContent = String(ov.formats.Doubles || 0);
  document.getElementById('fmt-either').textContent = String(ov.formats.Either || 0);
  document.getElementById('fmt-waitlist').textContent = String(k.waitlisted_players || 0);

  const dv = ov.demand_validation || null;
  if (dv) {
    const verdictBadge = document.getElementById('verdict-badge');
    const verdictTitle = document.getElementById('verdict-title');
    const verdictSummary = document.getElementById('verdict-summary');

    verdictBadge.textContent = dv.verdict_label;
    verdictBadge.classList.toggle('is-ready', dv.verdict === 'ready_to_launch');
    verdictTitle.textContent =
      dv.verdict === 'ready_to_launch'
        ? 'Green-Light Signal: Ready to Lock Venue & Launch'
        : dv.verdict === 'promising_traction'
          ? 'Traction Building: Push Club Shares & Warm Sponsors'
          : 'Demand Test Active: Build Momentum Before Venue Deposit';
    verdictSummary.textContent = dv.verdict_summary;

    document.getElementById('sig-player-ratio').textContent = `${dv.player_count} / ${dv.player_target} (${dv.player_goal_pct}%)`;
    document.getElementById('sig-player-fill').style.width = `${Math.max(4, dv.player_goal_pct)}%`;
    document.getElementById('sig-entry-pool').textContent = `Est. entry fee pool: ${formatPkr(dv.estimated_entry_revenue_pkr)}`;

    document.getElementById('sig-sponsor-ratio').textContent = `${formatPkr(dv.sponsor_pipeline_pkr)} / ${formatPkr(dv.sponsor_goal_pkr)}`;
    document.getElementById('sig-sponsor-fill').style.width = `${Math.max(4, dv.sponsor_coverage_pct)}%`;
    document.getElementById('sig-sponsor-count').textContent = `${dv.sponsor_interest_count} ${dv.sponsor_interest_count === 1 ? 'brand' : 'brands'} interested (goal: ${dv.sponsor_target}+)`;

    document.getElementById('sig-fee-accept').textContent = `${dv.fee_acknowledged_count} / ${dv.player_count} fee ok`;
    document.getElementById('sig-partner-needed').textContent = `${dv.needs_partner_count} need doubles partner`;
    document.getElementById('sig-top-area').textContent = dv.top_areas?.[0]
      ? `Top area: ${dv.top_areas[0].area} (${dv.top_areas[0].count})`
      : 'Top area: Waiting for data';

    const areaBars = document.getElementById('overview-area-bars');
    areaBars.innerHTML = dv.top_areas?.length
      ? dv.top_areas
          .map(
            a => `
          <div class="area-bar-row">
            <div class="area-bar-head">
              <strong>${escapeHtml(a.area)}</strong>
              <span>${a.count} ${a.count === 1 ? 'player' : 'players'} · ${a.pct}%</span>
            </div>
            <div class="area-bar-track"><div class="area-bar-fill" style="width: ${Math.max(8, a.pct)}%"></div></div>
          </div>
        `
          )
          .join('')
      : '<div class="empty-state">No Karachi area data yet. Share your link to map player demand.</div>';

    document.getElementById('skl-beginner').textContent = String(dv.skill_levels?.Beginner || 0);
    document.getElementById('skl-intermediate').textContent = String(dv.skill_levels?.Intermediate || 0);
    document.getElementById('skl-advanced').textContent = String(dv.skill_levels?.Advanced || 0);

    const ageChips = document.getElementById('overview-age-chips');
    ageChips.innerHTML = Object.entries(dv.age_groups || {})
      .map(([age, count]) => `<span class="age-chip">${escapeHtml(age)}: ${count}</span>`)
      .join('');
  }

  const tierWrap = document.getElementById('overview-tier-slots');
  tierWrap.innerHTML = (ov.sponsor_tiers || [])
    .map(
      t => `
      <div class="tier-slot-row">
        <strong>${escapeHtml(t.tier)}</strong>
        <span class="tier-slot-stat">${t.confirmed} / ${t.cap} confirmed · ${t.remaining} open</span>
      </div>
    `
    )
    .join('');

  const recentBookings = document.getElementById('recent-bookings-list');
  recentBookings.innerHTML = ov.recent_bookings.length
    ? ov.recent_bookings
        .map(
          b => `
        <div class="compact-row">
          <div>
            <strong>${escapeHtml(b.full_name)}</strong>
            <small>${escapeHtml(b.booking_code)} · ${escapeHtml(b.play_format)} · ${escapeHtml(b.karachi_area)}</small>
          </div>
          <span class="status-pill is-${escapeHtml(b.booking_status)}">${escapeHtml(labelStatus(b.booking_status))}</span>
        </div>
      `
        )
        .join('')
    : '<div class="empty-state">No player registrations yet.</div>';

  const recentActivity = document.getElementById('recent-activity-list');
  recentActivity.innerHTML = ov.recent_activity.length
    ? ov.recent_activity
        .map(
          a => `
        <div class="compact-row">
          <div>
            <strong>${escapeHtml(labelStatus(a.action))} · ${escapeHtml(a.entity_id)}</strong>
            <small>${escapeHtml(a.actor_email)} · ${escapeHtml(formatDate(a.created_at))}</small>
          </div>
          <span class="status-pill">${escapeHtml(labelStatus(a.entity_type))}</span>
        </div>
      `
        )
        .join('')
    : '<div class="empty-state">No organizer activity logged yet.</div>';
}

function buildPlayerWaMessage(b) {
  const fee = formatPkr(state.settings?.entry_fee_pkr || 1000);
  if (b.booking_status === 'pending_payment') {
    return `Salam ${b.full_name}! Your Karachi Badminton Open slot (${b.booking_code}) is reserved. Please send the ${fee} entry fee and reply with your transaction reference to confirm your spot.`;
  }
  if (b.booking_status === 'confirmed' || b.booking_status === 'checked_in') {
    return `Salam ${b.full_name}! Your Karachi Badminton Open entry (${b.booking_code} — ${b.play_format}) is CONFIRMED. Venue: ${state.settings?.venue_name || 'Karachi'}. See you on court!`;
  }
  if (b.booking_status === 'waitlisted') {
    return `Salam ${b.full_name}! You are on the Karachi Badminton Open priority waitlist (${b.booking_code}). We will message you right away if a court slot opens.`;
  }
  return `Salam ${b.full_name}! Thanks for registering for Karachi Badminton Open (${b.booking_code} — ${b.play_format}). Reaching out with the latest schedule update.`;
}

function renderPlayers() {
  const list = document.getElementById('players-list');
  const countEl = document.getElementById('players-result-count');
  countEl.textContent = `Showing ${state.bookings.length} player ${state.bookings.length === 1 ? 'entry' : 'entries'}`;

  if (!state.bookings.length) {
    list.innerHTML = '<div class="empty-state">No players match your current search or filter.</div>';
    return;
  }

  list.innerHTML = state.bookings
    .map(b => {
      const waUrl = `https://wa.me/${toWaNumber(b.whatsapp_phone)}?text=${encodeURIComponent(buildPlayerWaMessage(b))}`;
      const isCheckedIn = b.booking_status === 'checked_in';
      const partnerMeta =
        b.partner_name
          ? `<span class="meta-chip">Partner: ${escapeHtml(b.partner_name)}${b.partner_phone ? ` (${escapeHtml(b.partner_phone)})` : ''}</span>`
          : b.partner_status && b.partner_status !== 'Not applicable'
            ? `<span class="meta-chip">Partner: ${escapeHtml(b.partner_status)}</span>`
            : '';

      return `
        <article class="record-card" data-booking-id="${escapeHtml(b.id)}">
          <div class="record-top">
            <div>
              <div class="record-code">${escapeHtml(b.booking_code)} · ${escapeHtml(formatDate(b.created_at))}</div>
              <h3 class="record-title">${escapeHtml(b.full_name)}</h3>
              <div class="record-sub">${escapeHtml(b.whatsapp_phone)} · ${escapeHtml(b.karachi_area)}</div>
            </div>
            <div class="badges-col">
              <span class="status-pill is-${escapeHtml(b.booking_status)}">${escapeHtml(labelStatus(b.booking_status))}</span>
              <span class="status-pill is-${escapeHtml(b.payment_status)}">${escapeHtml(labelStatus(b.payment_status))}</span>
            </div>
          </div>

          <div class="meta-chips">
            <span class="meta-chip">${escapeHtml(b.play_format)}</span>
            <span class="meta-chip">${escapeHtml(b.skill_level)}</span>
            <span class="meta-chip">Age ${escapeHtml(b.age_group)}</span>
            ${partnerMeta}
            ${b.payment_reference ? `<span class="meta-chip">TXN: ${escapeHtml(b.payment_reference)}</span>` : ''}
          </div>

          <div class="quick-actions">
            <a class="btn btn-lime" href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
            <a class="btn btn-outline" href="tel:${escapeHtml(b.whatsapp_phone)}">Call</a>
            <button type="button" class="btn ${isCheckedIn ? 'btn-dark' : 'btn-outline'}" data-checkin-id="${escapeHtml(b.id)}" data-checked-in="${isCheckedIn}">
              ${isCheckedIn ? 'Checked In ✓' : 'Check In'}
            </button>
          </div>

          <div class="edit-drawer">
            <div class="edit-grid">
              <label>Booking Status
                <select data-field="booking_status">
                  ${['new', 'contacted', 'pending_payment', 'confirmed', 'waitlisted', 'checked_in', 'cancelled']
                    .map(v => `<option value="${v}" ${b.booking_status === v ? 'selected' : ''}>${labelStatus(v)}</option>`)
                    .join('')}
                </select>
              </label>
              <label>Payment Status
                <select data-field="payment_status">
                  ${['unpaid', 'submitted', 'verified', 'waived']
                    .map(v => `<option value="${v}" ${b.payment_status === v ? 'selected' : ''}>${labelStatus(v)}</option>`)
                    .join('')}
                </select>
              </label>
              <label>Payment Method
                <select data-field="payment_method">
                  ${['none', 'jazzcash', 'easypaisa', 'bank_transfer', 'cash']
                    .map(v => `<option value="${v}" ${b.payment_method === v ? 'selected' : ''}>${labelStatus(v)}</option>`)
                    .join('')}
                </select>
              </label>
              <label>TXN Reference
                <input type="text" data-field="payment_reference" value="${escapeHtml(b.payment_reference || '')}" placeholder="e.g. JC-550192" />
              </label>
            </div>
            <label>Organizer Notes
              <textarea data-field="admin_notes" placeholder="Internal notes, seeding, payment verification…">${escapeHtml(b.admin_notes || '')}</textarea>
            </label>
            <div class="edit-footer">
              <button type="button" class="btn btn-danger btn-sm" data-delete-booking="${escapeHtml(b.id)}">Remove</button>
              <button type="button" class="btn btn-dark btn-sm" data-save-booking="${escapeHtml(b.id)}">Save Changes</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderSponsors() {
  const list = document.getElementById('sponsors-list');
  const countEl = document.getElementById('sponsors-result-count');
  countEl.textContent = `Showing ${state.sponsors.length} sponsor ${state.sponsors.length === 1 ? 'enquiry' : 'enquiries'}`;

  if (!state.sponsors.length) {
    list.innerHTML = '<div class="empty-state">No sponsorship enquiries match your filter.</div>';
    return;
  }

  list.innerHTML = state.sponsors
    .map(s => {
      const waText = `Salam ${s.contact_name}! Following up regarding ${s.business_name}'s Karachi Badminton Open sponsorship enquiry (${s.reference_code} — ${s.tier_selected}).`;
      const waUrl = `https://wa.me/${toWaNumber(s.whatsapp_phone)}?text=${encodeURIComponent(waText)}`;

      return `
        <article class="record-card" data-sponsor-id="${escapeHtml(s.id)}">
          <div class="record-top">
            <div>
              <div class="record-code">${escapeHtml(s.reference_code)} · ${escapeHtml(formatDate(s.created_at))}</div>
              <h3 class="record-title">${escapeHtml(s.business_name)}</h3>
              <div class="record-sub">${escapeHtml(s.contact_name)} · ${escapeHtml(s.whatsapp_phone)}</div>
            </div>
            <div class="badges-col">
              <span class="status-pill is-${escapeHtml(s.status)}">${escapeHtml(labelStatus(s.status))}</span>
            </div>
          </div>

          <div class="meta-chips">
            <span class="meta-chip">${escapeHtml(s.tier_selected)}</span>
            <span class="meta-chip">${escapeHtml(s.business_category)}</span>
            <span class="meta-chip">${escapeHtml(formatPkr(s.estimated_value_pkr))}</span>
          </div>

          ${s.contribution_notes ? `<div class="record-sub"><strong>Offer:</strong> ${escapeHtml(s.contribution_notes)}</div>` : ''}

          <div class="quick-actions">
            <a class="btn btn-lime" href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
            <a class="btn btn-outline" href="tel:${escapeHtml(s.whatsapp_phone)}">Call</a>
          </div>

          <div class="edit-drawer">
            <div class="edit-grid">
              <label>Pipeline Status
                <select data-field="status">
                  ${['new', 'contacted', 'negotiating', 'confirmed', 'declined']
                    .map(v => `<option value="${v}" ${s.status === v ? 'selected' : ''}>${labelStatus(v)}</option>`)
                    .join('')}
                </select>
              </label>
              <label>Estimated Value (PKR)
                <input type="number" min="0" step="500" data-field="estimated_value_pkr" value="${escapeHtml(s.estimated_value_pkr)}" />
              </label>
            </div>
            <label>Organizer Notes
              <textarea data-field="admin_notes" placeholder="Deck sent, logo received, deliverables agreed…">${escapeHtml(s.admin_notes || '')}</textarea>
            </label>
            <div class="edit-footer">
              <button type="button" class="btn btn-danger btn-sm" data-delete-sponsor="${escapeHtml(s.id)}">Remove</button>
              <button type="button" class="btn btn-dark btn-sm" data-save-sponsor="${escapeHtml(s.id)}">Save Changes</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderSettingsForm() {
  const form = document.getElementById('settings-form');
  const s = state.settings;
  if (!form || !s) return;

  const modeRadio = form.querySelector(`input[name="registration_mode"][value="${s.registration_mode}"]`);
  if (modeRadio) modeRadio.checked = true;
  form.elements.event_dates_label.value = s.event_dates_label || '';
  form.elements.venue_name.value = s.venue_name || '';
  form.elements.entry_fee_pkr.value = s.entry_fee_pkr ?? 1000;
  form.elements.winner_prize_pkr.value = s.winner_prize_pkr ?? 15000;
  form.elements.max_players.value = s.max_players ?? 32;
  form.elements.max_doubles_teams.value = s.max_doubles_teams ?? 16;
  form.elements.organizer_phone.value = s.organizer_phone || '';
  form.elements.organizer_email.value = s.organizer_email || '';
  form.elements.payment_instructions.value = s.payment_instructions || '';
}

// Event Delegation for Players List
document.getElementById('players-list').addEventListener('click', async event => {
  const checkinBtn = event.target.closest('[data-checkin-id]');
  if (checkinBtn) {
    const id = checkinBtn.dataset.checkinId;
    const isChecked = checkinBtn.dataset.checkedIn === 'true';
    checkinBtn.disabled = true;
    try {
      const res = await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ booking_status: isChecked ? 'confirmed' : 'checked_in' })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Update failed.');
      showToast(isChecked ? 'Moved back to Confirmed.' : 'Player marked Checked In ✓');
      await refreshAll();
    } catch (err) {
      showToast(err.message);
    } finally {
      checkinBtn.disabled = false;
    }
    return;
  }

  const saveBtn = event.target.closest('[data-save-booking]');
  if (saveBtn) {
    const id = saveBtn.dataset.saveBooking;
    const card = saveBtn.closest('.record-card');
    const payload = {};
    card.querySelectorAll('[data-field]').forEach(input => {
      payload[input.dataset.field] = input.value;
    });
    saveBtn.disabled = true;
    try {
      const res = await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed.');
      showToast(`Saved ${data.booking.booking_code} ✓`);
      await refreshAll();
    } catch (err) {
      showToast(err.message);
    } finally {
      saveBtn.disabled = false;
    }
    return;
  }

  const delBtn = event.target.closest('[data-delete-booking]');
  if (delBtn) {
    if (!window.confirm('Remove this player booking permanently?')) return;
    const id = delBtn.dataset.deleteBooking;
    delBtn.disabled = true;
    try {
      const res = await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      showToast('Booking removed.');
      await refreshAll();
    } catch (err) {
      showToast(err.message);
    } finally {
      delBtn.disabled = false;
    }
  }
});

// Event Delegation for Sponsors List
document.getElementById('sponsors-list').addEventListener('click', async event => {
  const saveBtn = event.target.closest('[data-save-sponsor]');
  if (saveBtn) {
    const id = saveBtn.dataset.saveSponsor;
    const card = saveBtn.closest('.record-card');
    const payload = {};
    card.querySelectorAll('[data-field]').forEach(input => {
      payload[input.dataset.field] = input.dataset.field === 'estimated_value_pkr' ? Number(input.value) : input.value;
    });
    saveBtn.disabled = true;
    try {
      const res = await apiFetch(`/api/admin/sponsors/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed.');
      showToast(`Saved ${data.sponsor.reference_code} ✓`);
      await refreshAll();
    } catch (err) {
      showToast(err.message);
    } finally {
      saveBtn.disabled = false;
    }
    return;
  }

  const delBtn = event.target.closest('[data-delete-sponsor]');
  if (delBtn) {
    if (!window.confirm('Remove this sponsorship enquiry permanently?')) return;
    const id = delBtn.dataset.deleteSponsor;
    delBtn.disabled = true;
    try {
      const res = await apiFetch(`/api/admin/sponsors/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      showToast('Sponsor enquiry removed.');
      await refreshAll();
    } catch (err) {
      showToast(err.message);
    } finally {
      delBtn.disabled = false;
    }
  }
});

// Settings Submit
document.getElementById('settings-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const btn = document.getElementById('save-settings-btn');
  const fd = new FormData(form);
  const payload = {
    registration_mode: fd.get('registration_mode'),
    event_dates_label: fd.get('event_dates_label'),
    venue_name: fd.get('venue_name'),
    entry_fee_pkr: Number(fd.get('entry_fee_pkr')),
    winner_prize_pkr: Number(fd.get('winner_prize_pkr')),
    max_players: Number(fd.get('max_players')),
    max_doubles_teams: Number(fd.get('max_doubles_teams')),
    organizer_phone: fd.get('organizer_phone'),
    organizer_email: fd.get('organizer_email'),
    payment_instructions: fd.get('payment_instructions')
  };
  btn.disabled = true;
  try {
    const res = await apiFetch('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Could not save settings.');
    showToast('Live tournament settings saved ✓');
    await refreshAll();
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.disabled = false;
  }
});

// CSV Exports
async function downloadCsv(type) {
  try {
    const res = await apiFetch(`/api/admin/export?type=${type}`);
    if (!res.ok) throw new Error('Unable to export CSV.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karachi-open-${type}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded karachi-open-${type}.csv`);
  } catch (err) {
    showToast(err.message);
  }
}

document.getElementById('export-players-btn').addEventListener('click', () => downloadCsv('players'));
document.getElementById('export-sponsors-btn').addEventListener('click', () => downloadCsv('sponsors'));

async function copyOutreachPitch(kind) {
  const siteUrl = `${window.location.origin}/`;
  const s = state.settings || {};
  const dv = state.overview?.demand_validation || {};
  const feeStr = formatPkr(s.entry_fee_pkr || 1000);
  const prizeStr = formatPkr(s.winner_prize_pkr || 15000);
  const playerCount = dv.player_count || 0;
  const target = dv.player_target || s.max_players || 32;
  const spectatorBand = target <= 36 ? '80–150' : '150–250';
  const topArea = dv.top_areas?.[0]?.area || 'DHA / Gulshan / PECHS';

  const text =
    kind === 'player'
      ? `Salam everyone! We’re checking demand for Karachi Badminton Open (Edition 01) — a tight ${target}-player indoor tournament with Beginner, Intermediate & Advanced skill flights, Singles & Doubles, match photography, and a ${prizeStr} target prize pool.\n\nZero payment today (est. ${feeStr} entry only if we launch). Already ${playerCount}/${target} players in — drop your name & Karachi area in 30 seconds so we pick the closest venue and unlock Edition 01:\n${siteUrl}`
      : `Salam! We’re validating Karachi Badminton Open (Edition 01) — a 5-day indoor community tournament targeting ${target}+ Karachi players and ${spectatorBand} spectators across ${topArea} (already ${playerCount} players signed up).\n\nWe’re opening non-binding Founding Sponsor holds (PKR 2,500–25,000 or product/voucher barter) — zero payment until player demand locks and you approve final dates. Take a quick look at the tiers:\n${siteUrl}#sponsors`;

  try {
    await navigator.clipboard.writeText(text);
    showToast(kind === 'player' ? 'Player WhatsApp pitch copied ✓' : 'Sponsor WhatsApp pitch copied ✓');
  } catch {
    window.prompt('Copy outreach pitch:', text);
  }
}

document.getElementById('copy-player-pitch-btn').addEventListener('click', () => copyOutreachPitch('player'));
document.getElementById('copy-sponsor-pitch-btn').addEventListener('click', () => copyOutreachPitch('sponsor'));

// Navigation & Filters
document.querySelectorAll('[data-view]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});
document.querySelectorAll('[data-jump-view]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.jumpView));
});
document.querySelectorAll('[data-jump-settings]').forEach(btn => {
  btn.addEventListener('click', () => switchView('settings'));
});

document.getElementById('refresh-btn').addEventListener('click', async () => {
  try {
    await refreshAll();
    showToast('Dashboard refreshed.');
  } catch (err) {
    showToast(err.message);
  }
});

document.getElementById('logout-btn').addEventListener('click', () => signOut(true));

let playerSearchTimer;
document.getElementById('player-search').addEventListener('input', e => {
  state.playerFilters.q = e.target.value;
  window.clearTimeout(playerSearchTimer);
  playerSearchTimer = window.setTimeout(async () => {
    const res = await apiFetch(buildBookingsUrl());
    const data = await res.json();
    if (data.ok) {
      state.bookings = data.bookings;
      renderPlayers();
    }
  }, 180);
});

document.getElementById('player-format-filter').addEventListener('change', async e => {
  state.playerFilters.format = e.target.value;
  const res = await apiFetch(buildBookingsUrl());
  const data = await res.json();
  if (data.ok) {
    state.bookings = data.bookings;
    renderPlayers();
  }
});

document.getElementById('player-status-pills').addEventListener('click', async e => {
  const pill = e.target.closest('.pill');
  if (!pill) return;
  document.querySelectorAll('#player-status-pills .pill').forEach(p => p.classList.toggle('active', p === pill));
  state.playerFilters.status = pill.dataset.status;
  const res = await apiFetch(buildBookingsUrl());
  const data = await res.json();
  if (data.ok) {
    state.bookings = data.bookings;
    renderPlayers();
  }
});

let sponsorSearchTimer;
document.getElementById('sponsor-search').addEventListener('input', e => {
  state.sponsorFilters.q = e.target.value;
  window.clearTimeout(sponsorSearchTimer);
  sponsorSearchTimer = window.setTimeout(async () => {
    const res = await apiFetch(buildSponsorsUrl());
    const data = await res.json();
    if (data.ok) {
      state.sponsors = data.sponsors;
      renderSponsors();
    }
  }, 180);
});

document.getElementById('sponsor-tier-filter').addEventListener('change', async e => {
  state.sponsorFilters.tier = e.target.value;
  const res = await apiFetch(buildSponsorsUrl());
  const data = await res.json();
  if (data.ok) {
    state.sponsors = data.sponsors;
    renderSponsors();
  }
});

document.getElementById('sponsor-status-pills').addEventListener('click', async e => {
  const pill = e.target.closest('.pill');
  if (!pill) return;
  document.querySelectorAll('#sponsor-status-pills .pill').forEach(p => p.classList.toggle('active', p === pill));
  state.sponsorFilters.status = pill.dataset.status;
  const res = await apiFetch(buildSponsorsUrl());
  const data = await res.json();
  if (data.ok) {
    state.sponsors = data.sponsors;
    renderSponsors();
  }
});

initAuthGate();
