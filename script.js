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
  sponsor_tiers: []
};

function formatPkr(amount) {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
}

function toWaNumber(phone) {
  const digits = String(phone || '03161412633').replace(/\D/g, '');
  if (digits.startsWith('03') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.startsWith('92')) return digits;
  return digits || '923161412633';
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

function renderAvailability(data) {
  liveAvailability = data;
  const s = data.settings;
  const c = data.counts;

  const feeStr = formatPkr(s.entry_fee_pkr);
  const prizeStr = formatPkr(s.winner_prize_pkr);

  document.getElementById('hero-max-players').textContent = String(s.max_players);
  document.getElementById('strip-dates').textContent = s.event_dates_label.toUpperCase();
  document.getElementById('strip-players').textContent = `${s.max_players} PLAYERS`;
  document.getElementById('strip-teams').textContent = `${s.max_doubles_teams} TEAMS`;
  document.getElementById('strip-venue').textContent = s.venue_name;
  document.getElementById('strip-venue-sub').textContent = 'Karachi tournament court';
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

  paymentInstructionsText.textContent =
    s.payment_instructions ||
    `Send ${feeStr} via JazzCash, Easypaisa, or Bank Transfer and share your TXN reference with ${s.organizer_phone}.`;

  const pct =
    s.registration_mode === 'interest'
      ? Math.min(100, Math.max(8, Math.round((c.total_interest_and_bookings / Math.max(1, s.max_players)) * 100)))
      : Math.min(100, Math.max(6, Math.round((c.reserved_slots / Math.max(1, s.max_players)) * 100)));
  capacityFill.style.width = `${pct}%`;
  capacityMeta.textContent = `${feeStr} entry fee · ${s.venue_name}`;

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
    paymentDetailsBlock.hidden = true;
    playerControls.forEach(el => (el.disabled = true));
  } else {
    // interest mode
    announcementText.textContent = 'BUILDING KARACHI’S NEXT BADMINTON COMMUNITY EVENT';
    announcementCta.innerHTML = 'Register your interest <span aria-hidden="true">↗</span>';
    pill.textContent = 'INTEREST REGISTRATION OPEN';
    modeCopy.textContent =
      'This is an interest check, not a paid booking yet. Submit your details to get a KBO reference code and first access when dates & venue lock in.';
    kicker.textContent = 'PLAYER INTEREST';
    heading.innerHTML = 'Save your spot<br>on the interest list.';
    feeLabel.textContent = `I’m interested in participating if the estimated entry fee is ${feeStr}.`;
    submitBtn.innerHTML = 'Submit player interest <span>↗</span>';
    legal.textContent = 'Submitting this form does not require payment today. You will receive a reference code instantly.';
    capacityLabel.textContent = 'COMMUNITY INTEREST';
    capacityValue.textContent = `${c.total_interest_and_bookings} / ${s.max_players} target`;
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

function renderReceipt(container, { code, statusLabel, summary, organizerPhone, waText }) {
  container.classList.remove('is-error');
  container.classList.add('show');
  const waUrl = `https://wa.me/${toWaNumber(organizerPhone)}?text=${encodeURIComponent(waText)}`;
  container.innerHTML = `
    <div class="receipt-card">
      <div class="receipt-head">
        <span class="receipt-code">${code}</span>
        <span class="receipt-badge">${statusLabel}</span>
      </div>
      <div>${summary}</div>
      <div class="receipt-actions">
        <button type="button" class="receipt-btn secondary" data-copy-code="${code}">Copy code</button>
        <a class="receipt-btn" href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp Organizer ↗</a>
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
  submitBtn.textContent = 'Submitting registration…';

  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formToPayload(playerForm))
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      renderFormError(msgEl, data.error || 'Could not submit your registration. Please check your details.');
      return;
    }

    const b = data.booking;
    const statusMap = {
      new: 'INTEREST RECORDED',
      pending_payment: 'SPOT RESERVED · PENDING PAYMENT',
      waitlisted: 'WAITLISTED',
      confirmed: 'CONFIRMED'
    };
    const label = statusMap[b.booking_status] || b.booking_status.toUpperCase();
    const summary =
      b.booking_status === 'pending_payment'
        ? `Thanks, ${b.full_name}! Your ${b.play_format} slot is temporarily held. Share code ${b.booking_code} with your ${formatPkr(data.entry_fee_pkr)} payment reference on WhatsApp to confirm.`
        : b.booking_status === 'waitlisted'
          ? `Thanks, ${b.full_name}! You’re on the priority waitlist (${b.play_format}). Keep reference ${b.booking_code} — we’ll WhatsApp you if a court slot opens.`
          : `Thanks, ${b.full_name}! Your Karachi Open player interest (${b.play_format}) is logged under reference ${b.booking_code}. We’ll message you on WhatsApp with confirmed dates and venue.`;

    renderReceipt(msgEl, {
      code: b.booking_code,
      statusLabel: label,
      summary,
      organizerPhone: data.organizer_phone,
      waText: `Salam! I registered for Karachi Badminton Open (${b.play_format}). Name: ${b.full_name}, Booking Code: ${b.booking_code}.`
    });

    playerForm.reset();
    syncPartnerVisibility();
    showToast(`Registration saved · Reference ${b.booking_code}`);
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
  submitBtn.textContent = 'Sending enquiry…';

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
    renderReceipt(msgEl, {
      code: s.reference_code,
      statusLabel: 'ENQUIRY RECEIVED',
      summary: `Thank you! Your sponsorship enquiry for ${s.business_name} (${s.tier_selected}) is logged under ${s.reference_code}. Our organizer team will reach out on WhatsApp.`,
      organizerPhone: data.organizer_phone,
      waText: `Salam! We submitted a Karachi Badminton Open sponsorship enquiry for ${s.business_name} (${s.tier_selected}). Ref: ${s.reference_code}.`
    });

    sponsorForm.reset();
    showToast(`Sponsor enquiry sent · Reference ${s.reference_code}`);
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
