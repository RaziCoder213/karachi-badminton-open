const tabs = document.querySelectorAll('.form-tab');
const forms = document.querySelectorAll('.interest-form');
const tierSelect = document.getElementById('tier-select');
const toast = document.getElementById('toast');
const playerForm = document.getElementById('player-form');
const sponsorForm = document.getElementById('sponsor-form');
const partnerSelect = document.getElementById('partner-select');
const partnerDetailsBlock = document.getElementById('partner-details-block');
const paymentDetailsBlock = document.getElementById('payment-details-block');

let liveAvailability = {
  mode: 'demo_preview',
  settings: {
    registration_mode: 'interest',
    event_dates_label: 'Dates TBC · 5-Day Event',
    venue_name: 'Indoor Venue, Karachi (TBC)',
    entry_fee_pkr: 1000,
    winner_prize_pkr: 15000,
    max_players: 64,
    max_doubles_teams: 32,
    organizer_phone: '03161412633',
    organizer_email: 'codingwithrazi@gmail.com',
    payment_instructions: ''
  },
  counts: {
    total_interest_and_bookings: 0,
    reserved_slots: 0,
    confirmed_players: 0,
    waitlisted_players: 0,
    remaining_slots: 64,
    is_full: false
  },
  demand: {
    player_count: 0,
    player_target: 64,
    player_progress_pct: 0,
    sponsor_interest_count: 0,
    sponsor_target: 5,
    formats: { Singles: 0, Doubles: 0, Either: 0 },
    top_areas: []
  },
  sponsor_tiers: []
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPkr(amount) {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

function toWaNumber(phone) {
  const digits = String(phone || '03161412633').replace(/\D/g, '');
  if (digits.startsWith('03') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.startsWith('92')) return digits;
  return digits || '923161412633';
}

function getShareSiteUrl() {
  try {
    return `${window.location.origin}/`;
  } catch {
    return 'https://karachi-badminton-open.vercel.app/';
  }
}

function activatePanel(panelId) {
  tabs.forEach(tab => {
    const active = tab.dataset.panel === panelId;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  forms.forEach(form =>
    form.classList.toggle('active', form.id === (panelId === 'player-panel' ? 'player-form' : 'sponsor-form'))
  );
}

tabs.forEach(tab => tab.addEventListener('click', () => activatePanel(tab.dataset.panel)));

document.querySelectorAll('[data-tier]').forEach(link => {
  link.addEventListener('click', () => {
    const tier = link.dataset.tier;
    const option = [...tierSelect.options].find(o => o.textContent.startsWith(tier));
    if (option) tierSelect.value = option.value;
    activatePanel('sponsor-panel');
  });
});

document.querySelectorAll('[data-open-sponsor]').forEach(link => {
  link.addEventListener('click', () => activatePanel('sponsor-panel'));
});

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 4500);
}

function syncPartnerVisibility() {
  const formatChecked = playerForm.querySelector('input[name="format"]:checked')?.value || '';
  const hasPartner = partnerSelect.value === 'Yes';
  const show = hasPartner && (formatChecked === 'Doubles' || formatChecked === 'Either' || !formatChecked);
  partnerDetailsBlock.hidden = !show;
}

partnerSelect.addEventListener('change', syncPartnerVisibility);
playerForm.querySelectorAll('input[name="format"]').forEach(radio => {
  radio.addEventListener('change', syncPartnerVisibility);
});

function renderDemandPulse(data) {
  const s = data.settings;
  const c = data.counts;
  const d = data.demand || {
    player_count: c.total_interest_and_bookings,
    player_target: s.max_players,
    player_progress_pct: Math.min(100, Math.round((c.total_interest_and_bookings / Math.max(1, s.max_players)) * 100)),
    sponsor_interest_count: 0,
    sponsor_target: 5,
    formats: { Singles: 0, Doubles: 0, Either: 0 },
    top_areas: []
  };

  const heroPlayersStat = document.getElementById('hero-players-stat');
  const heroSlotsLabel = document.getElementById('hero-slots-label');
  const heroSponsorsStat = document.getElementById('hero-sponsors-stat');
  const heroSponsorsLabel = document.getElementById('hero-sponsors-label');
  const heroFeeStat = document.getElementById('hero-fee-stat');
  const heroFeeLabel = document.getElementById('hero-fee-label');

  if (s.registration_mode === 'booking_open') {
    heroPlayersStat.textContent = `${c.remaining_slots} / ${s.max_players}`;
    heroSlotsLabel.textContent = 'PLAYER SPOTS LEFT';
    heroFeeStat.textContent = formatPkr(s.entry_fee_pkr);
    heroFeeLabel.textContent = 'ENTRY FEE';
  } else {
    heroPlayersStat.textContent = `${d.player_count} / ${d.player_target}`;
    heroSlotsLabel.textContent = 'PLAYERS IN SO FAR';
    heroFeeStat.textContent = 'PKR 0';
    heroFeeLabel.textContent = 'DUE TODAY';
  }
  heroSponsorsStat.textContent = String(d.sponsor_interest_count);
  heroSponsorsLabel.textContent = d.sponsor_interest_count === 1 ? 'BRAND INTERESTED' : 'BRANDS INTERESTED';

  const pulseStatusTag = document.getElementById('pulse-status-tag');
  const pulseRatio = document.getElementById('pulse-player-ratio');
  const pulsePct = document.getElementById('pulse-player-pct');
  const pulseFill = document.getElementById('pulse-meter-fill');
  const pulseSingles = document.getElementById('pulse-singles');
  const pulseDoubles = document.getElementById('pulse-doubles');
  const pulseEither = document.getElementById('pulse-either');
  const pulseSponsors = document.getElementById('pulse-sponsors');
  const pulseAreaChips = document.getElementById('pulse-area-chips');
  const pulseFootNote = document.getElementById('pulse-foot-note');

  pulseRatio.textContent = `${d.player_count} / ${d.player_target}`;
  pulsePct.textContent =
    d.player_count === 0
      ? `Be among the first ${d.player_target} founding players`
      : `${d.player_progress_pct}% toward ${d.player_target}-player launch goal`;
  pulseFill.style.width = `${Math.max(6, d.player_progress_pct)}%`;
  pulseSingles.textContent = String(d.formats?.Singles ?? 0);
  pulseDoubles.textContent = String(d.formats?.Doubles ?? 0);
  pulseEither.textContent = String(d.formats?.Either ?? 0);
  pulseSponsors.textContent = String(d.sponsor_interest_count ?? 0);

  if (s.registration_mode === 'booking_open') {
    pulseStatusTag.textContent = 'LAUNCHED · BOOKING OPEN';
    pulseFootNote.textContent = `Venue locked: ${s.venue_name} · ${c.remaining_slots} spots remaining.`;
  } else if (d.player_progress_pct >= 80) {
    pulseStatusTag.textContent = 'NEAR LAUNCH THRESHOLD';
    pulseFootNote.textContent = 'Almost at goal — add your name to lock 48-hour priority access.';
  } else {
    pulseStatusTag.textContent = 'DEMAND CHECK ACTIVE';
    pulseFootNote.textContent = 'Zero payment collected until venue & dates officially lock.';
  }

  if (Array.isArray(d.top_areas) && d.top_areas.length > 0) {
    pulseAreaChips.innerHTML = d.top_areas
      .map(item => `<span class="area-chip">${escapeHtml(item.area)} · ${item.count}</span>`)
      .join('');
  } else {
    pulseAreaChips.innerHTML = '<span class="area-chip">First sign-ups decide the Karachi venue zone</span>';
  }
}

function renderAvailability(data) {
  liveAvailability = data;
  const s = data.settings;
  const c = data.counts;

  const feeStr = formatPkr(s.entry_fee_pkr);
  const prizeStr = formatPkr(s.winner_prize_pkr);

  renderDemandPulse(data);

  document.getElementById('strip-dates').textContent = s.event_dates_label.toUpperCase();
  document.getElementById('strip-players').textContent =
    s.registration_mode === 'interest' ? `${s.max_players} PLAYER GOAL` : `${s.max_players} PLAYERS`;
  document.getElementById('strip-teams').textContent = `${s.max_doubles_teams} DOUBLES TEAMS`;
  document.getElementById('strip-venue').textContent = s.venue_name;
  document.getElementById('strip-venue-sub').textContent =
    s.registration_mode === 'interest' ? 'Zone picked from player sign-ups' : 'Karachi tournament court';
  document.getElementById('prize-amount').textContent = prizeStr;
  document.getElementById('prize-entry-fee').textContent = feeStr;

  const footerPhone = document.getElementById('footer-phone-link');
  const footerEmail = document.getElementById('footer-email-link');
  footerPhone.href = `tel:${s.organizer_phone}`;
  footerPhone.textContent = `Phone / WhatsApp: ${s.organizer_phone}`;
  footerEmail.href = `mailto:${s.organizer_email}`;
  footerEmail.textContent = `Email: ${s.organizer_email}`;

  const pill = document.getElementById('registration-status-pill');
  const announcementText = document.getElementById('announcement-text');
  const announcementCta = document.getElementById('announcement-cta');
  const modeCopy = document.getElementById('register-mode-copy');
  const kicker = document.getElementById('player-form-kicker');
  const heading = document.getElementById('player-form-heading');
  const feeLabel = document.getElementById('fee-checkbox-label');
  const submitBtn = document.getElementById('player-submit-btn');
  const legal = document.getElementById('player-form-legal');
  const capacityLabel = document.getElementById('capacity-label');
  const capacityValue = document.getElementById('capacity-value');
  const capacityFill = document.getElementById('capacity-fill');
  const capacityMeta = document.getElementById('capacity-meta');
  const paymentInstructionsText = document.getElementById('payment-instructions-text');
  const zeroRiskNote = document.getElementById('zero-risk-note');

  paymentInstructionsText.textContent =
    s.payment_instructions ||
    `Send ${feeStr} via JazzCash, Easypaisa, or Bank Transfer and share your TXN reference with ${s.organizer_phone}.`;

  const pct =
    s.registration_mode === 'interest'
      ? Math.min(100, Math.max(8, Math.round((c.total_interest_and_bookings / Math.max(1, s.max_players)) * 100)))
      : Math.min(100, Math.max(6, Math.round((c.reserved_slots / Math.max(1, s.max_players)) * 100)));
  capacityFill.style.width = `${pct}%`;

  const playerControls = playerForm.querySelectorAll('input, select, textarea, button');

  if (s.registration_mode === 'booking_open') {
    const slotsLeft = c.remaining_slots;
    announcementText.textContent =
      slotsLeft > 0
        ? `BOOKINGS OPEN — ${slotsLeft} OF ${s.max_players} PLAYER SPOTS LEFT · ${s.event_dates_label.toUpperCase()}`
        : `PLAYER SLOTS FULL — WAITLIST OPEN · ${s.event_dates_label.toUpperCase()}`;
    announcementCta.innerHTML = slotsLeft > 0 ? 'Book your spot <span aria-hidden="true">↗</span>' : 'Join waitlist <span aria-hidden="true">↗</span>';
    pill.textContent = slotsLeft > 0 ? `BOOKING OPEN · ${slotsLeft} / ${s.max_players} LEFT` : 'SLOTS FULL · WAITLIST ACTIVE';
    modeCopy.textContent =
      slotsLeft > 0
        ? `Confirmed bookings are open (${feeStr} entry fee). Reserve your slot below to receive your unique KBO booking code and payment instructions.`
        : 'All primary player slots are currently reserved. Submit below to join the priority waitlist.';
    kicker.textContent = slotsLeft > 0 ? 'PLAYER SLOT BOOKING' : 'PRIORITY WAITLIST';
    heading.innerHTML = slotsLeft > 0 ? 'Reserve your<br>tournament slot.' : 'Join the priority<br>player waitlist.';
    feeLabel.textContent = `I acknowledge the ${feeStr} entry fee and understand my slot is confirmed once payment is verified.`;
    submitBtn.innerHTML = slotsLeft > 0 ? 'Reserve player slot <span>↗</span>' : 'Join player waitlist <span>↗</span>';
    legal.textContent = 'You will get a booking reference code immediately. Share it on WhatsApp with your payment reference to confirm.';
    capacityLabel.textContent = 'LIVE BOOKING CAPACITY';
    capacityValue.textContent = `${slotsLeft} / ${s.max_players} spots left`;
    capacityMeta.textContent = `${feeStr} entry fee · ${s.venue_name}`;
    zeroRiskNote.hidden = true;
    paymentDetailsBlock.hidden = slotsLeft === 0;
    playerControls.forEach(el => (el.disabled = false));
  } else if (s.registration_mode === 'waitlist_only') {
    announcementText.textContent = `WAITLIST OPEN — ${s.event_dates_label.toUpperCase()}`;
    announcementCta.innerHTML = 'Join waitlist <span aria-hidden="true">↗</span>';
    pill.textContent = 'WAITLIST REGISTRATION OPEN';
    modeCopy.textContent = 'Primary registrations are currently capped. Join the waitlist and we will message you on WhatsApp if a spot opens up.';
    kicker.textContent = 'PLAYER WAITLIST';
    heading.innerHTML = 'Join the backup<br>player waitlist.';
    feeLabel.textContent = `I’m interested in playing (${feeStr} entry fee) if a waitlist spot opens.`;
    submitBtn.innerHTML = 'Join player waitlist <span>↗</span>';
    legal.textContent = 'No payment is collected while on the waitlist.';
    capacityLabel.textContent = 'WAITLIST QUEUE';
    capacityValue.textContent = `${c.waitlisted_players} players waiting`;
    capacityMeta.textContent = `${feeStr} entry fee · ${s.venue_name}`;
    zeroRiskNote.hidden = false;
    paymentDetailsBlock.hidden = true;
    playerControls.forEach(el => (el.disabled = false));
  } else if (s.registration_mode === 'closed') {
    announcementText.textContent = `PLAYER REGISTRATION CLOSED · ${s.event_dates_label.toUpperCase()}`;
    announcementCta.innerHTML = 'Sponsor enquiry <span aria-hidden="true">↗</span>';
    pill.textContent = 'PLAYER REGISTRATION CLOSED';
    modeCopy.textContent = `Player registration is currently closed. Reach out on WhatsApp (${s.organizer_phone}) or submit a sponsorship enquiry.`;
    kicker.textContent = 'REGISTRATION CLOSED';
    heading.innerHTML = 'Player entries<br>are now closed.';
    feeLabel.textContent = `Entry fee: ${feeStr}`;
    submitBtn.innerHTML = 'Registration closed';
    legal.textContent = `Questions? Message the organizer on WhatsApp at ${s.organizer_phone}.`;
    capacityLabel.textContent = 'TOURNAMENT ROSTER';
    capacityValue.textContent = `${c.confirmed_players} / ${s.max_players} confirmed`;
    capacityMeta.textContent = `${feeStr} entry fee · ${s.venue_name}`;
    zeroRiskNote.hidden = true;
    paymentDetailsBlock.hidden = true;
    playerControls.forEach(el => (el.disabled = true));
  } else {
    // interest / demand validation mode
    announcementText.textContent = `EDITION 01 DEMAND CHECK · ZERO PAYMENT TODAY · ${c.total_interest_and_bookings} / ${s.max_players} PLAYERS IN`;
    announcementCta.innerHTML = 'Add your name <span aria-hidden="true">↗</span>';
    pill.textContent = 'FREE DEMAND CHECK OPEN';
    modeCopy.textContent =
      'This is a free demand check — zero payment today. Add your name in 30 seconds to get a KBO reference code and 48-hour priority access once Karachi hits target.';
    kicker.textContent = 'PLAYER DEMAND CHECK · FREE';
    heading.innerHTML = 'Count me in for<br>Karachi Open 01.';
    feeLabel.textContent = `Count me in if Edition 01 launches at an estimated entry fee of ${feeStr} (zero payment due today).`;
    submitBtn.innerHTML = 'Add my name to Founding List <span>↗</span>';
    legal.textContent = 'Free demand check — no payment today. You’ll get an instant KBO code and a 1-tap WhatsApp invite for your badminton group.';
    capacityLabel.textContent = 'LAUNCH DEMAND GOAL';
    capacityValue.textContent = `${c.total_interest_and_bookings} / ${s.max_players} players in`;
    capacityMeta.textContent = `Est. fee ${feeStr} (paid only if we launch) · ${s.venue_name}`;
    zeroRiskNote.hidden = false;
    paymentDetailsBlock.hidden = true;
    playerControls.forEach(el => (el.disabled = false));
  }

  // Update live sponsor tier slots if returned
  if (Array.isArray(data.sponsor_tiers)) {
    data.sponsor_tiers.forEach(item => {
      const badge = document.querySelector(`[data-tier-slots="${item.tier}"]`);
      if (!badge) return;
      if (item.tier === 'Title Partner') {
        badge.textContent = item.remaining > 0 ? '1 SLOT OPEN' : 'CLAIMED';
      } else {
        badge.textContent = `${item.remaining} OF ${item.cap} OPEN`;
      }
    });
  }
}

async function loadAvailability() {
  try {
    const res = await fetch('/api/availability', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data.ok) renderAvailability(data);
  } catch {
    // Keep clean default copy if offline
  }
}

function renderReceipt(container, { code, statusLabel, summary, organizerPhone, waText, groupShareText, groupShareLabel }) {
  container.classList.remove('is-error');
  container.classList.add('show');
  const waUrl = `https://wa.me/${toWaNumber(organizerPhone)}?text=${encodeURIComponent(waText)}`;
  const shareUrl = groupShareText ? `https://wa.me/?text=${encodeURIComponent(groupShareText)}` : '';
  container.innerHTML = `
    <div class="receipt-card">
      <div class="receipt-head">
        <span class="receipt-code">${escapeHtml(code)}</span>
        <span class="receipt-badge">${escapeHtml(statusLabel)}</span>
      </div>
      <div>${escapeHtml(summary)}</div>
      <div class="receipt-actions">
        ${
          shareUrl
            ? `<a class="receipt-btn share" href="${shareUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(groupShareLabel || 'Share on WhatsApp')} ↗</a>`
            : ''
        }
        <a class="receipt-btn" href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp Organizer ↗</a>
        <button type="button" class="receipt-btn secondary" data-copy-code="${escapeHtml(code)}">Copy code</button>
      </div>
    </div>
  `;
  const copyBtn = container.querySelector('[data-copy-code]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = 'Copied ✓';
        showToast(`Reference ${code} copied to clipboard.`);
      } catch {
        showToast(`Your reference code is ${code}`);
      }
    });
  }
}

function renderFormError(container, errorText) {
  container.classList.add('show', 'is-error');
  container.textContent = errorText;
}

function formToPayload(form) {
  const fd = new FormData(form);
  const obj = {};
  for (const [k, v] of fd.entries()) obj[k] = v;
  const feeCheck = form.querySelector('input[name="feeInterest"]');
  if (feeCheck) obj.feeInterest = feeCheck.checked;
  return obj;
}

playerForm.addEventListener('submit', async event => {
  event.preventDefault();
  const msgEl = document.getElementById('player-form-message');
  const submitBtn = document.getElementById('player-submit-btn');

  if (!playerForm.reportValidity()) return;

  const originalHtml = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Recording your interest…';

  try {
    const payload = formToPayload(playerForm);
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      renderFormError(msgEl, data.error || 'Could not submit your registration. Please check your details.');
      return;
    }

    const b = data.booking;
    const areaLabel = b.karachi_area || payload.area || 'Karachi';
    const statusMap = {
      new: 'FOUNDING LIST · DEMAND RECORDED',
      pending_payment: 'SPOT RESERVED · PENDING PAYMENT',
      waitlisted: 'WAITLISTED',
      confirmed: 'CONFIRMED'
    };
    const label = statusMap[b.booking_status] || b.booking_status.toUpperCase();
    const feeStr = formatPkr(data.entry_fee_pkr);
    const summary =
      b.booking_status === 'pending_payment'
        ? `Thanks, ${b.full_name}! Your ${b.play_format} slot is temporarily held. Share code ${b.booking_code} with your ${feeStr} payment reference on WhatsApp to confirm.`
        : b.booking_status === 'waitlisted'
          ? `Thanks, ${b.full_name}! You’re on the priority waitlist (${b.play_format}). Keep reference ${b.booking_code} — we’ll WhatsApp you if a court slot opens.`
          : `You’re on the Founding List, ${b.full_name}! Your ${b.play_format} vote (${areaLabel}) is logged under ${b.booking_code} — zero payment today. Invite your badminton group below to help Karachi hit the launch goal faster!`;

    const siteUrl = getShareSiteUrl();
    const groupShareText = `Just added my name for the Karachi Badminton Open (Edition 01) demand check! Zero payment today — skill-grouped Singles & Doubles, est. ${feeStr} entry, PKR ${Number(liveAvailability.settings.winner_prize_pkr || 15000).toLocaleString('en-PK')} target prize. If 64+ Karachi players sign up, they’re locking an indoor court near the top-voted area. Add your name in 30s: ${siteUrl}`;

    renderReceipt(msgEl, {
      code: b.booking_code,
      statusLabel: label,
      summary,
      organizerPhone: data.organizer_phone,
      waText: `Salam! I joined the Karachi Badminton Open Edition 01 list (${b.play_format}, ${areaLabel}). Name: ${b.full_name}, Code: ${b.booking_code}.`,
      groupShareText,
      groupShareLabel: 'Invite Badminton Group (WhatsApp)'
    });

    playerForm.reset();
    syncPartnerVisibility();
    showToast(`You’re on the Founding List · ${b.booking_code}`);
    loadAvailability();
  } catch {
    renderFormError(msgEl, 'Network error while submitting. Please check your connection and try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalHtml;
  }
});

sponsorForm.addEventListener('submit', async event => {
  event.preventDefault();
  const msgEl = document.getElementById('sponsor-form-message');
  const submitBtn = document.getElementById('sponsor-submit-btn');

  if (!sponsorForm.reportValidity()) return;

  const originalHtml = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending sponsor interest…';

  try {
    const res = await fetch('/api/sponsors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formToPayload(sponsorForm))
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      renderFormError(msgEl, data.error || 'Could not submit your sponsorship enquiry.');
      return;
    }

    const s = data.sponsor;
    const siteUrl = getShareSiteUrl();
    renderReceipt(msgEl, {
      code: s.reference_code,
      statusLabel: 'NON-BINDING HOLD LOGGED',
      summary: `Thank you, ${s.contact_name}! Non-binding partner interest for ${s.business_name} (${s.tier_selected}) is logged under ${s.reference_code}. Zero commitment today — we’ll share verified Karachi player numbers and venue details on WhatsApp.`,
      organizerPhone: data.organizer_phone,
      waText: `Salam! We registered non-binding sponsorship interest for Karachi Badminton Open on behalf of ${s.business_name} (${s.tier_selected}). Ref: ${s.reference_code}.`,
      groupShareText: `Take a look at Karachi Badminton Open (Edition 01) — affordable local sponsorship tiers (PKR 2,500–25,000, zero payment until player demand locks): ${siteUrl}#sponsors`,
      groupShareLabel: 'Share Brief With Team (WhatsApp)'
    });

    sponsorForm.reset();
    showToast(`Sponsor interest logged · ${s.reference_code}`);
    loadAvailability();
  } catch {
    renderFormError(msgEl, 'Network error while submitting. Please try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalHtml;
  }
});

document.getElementById('year').textContent = new Date().getFullYear();

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.desktop-nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link =>
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  })
);

loadAvailability();
