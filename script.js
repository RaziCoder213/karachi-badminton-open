const tabs = document.querySelectorAll('.form-tab');
const forms = document.querySelectorAll('.interest-form');
const tierSelect = document.getElementById('tier-select');
const toast = document.getElementById('toast');
const playerForm = document.getElementById('player-form');
const sponsorForm = document.getElementById('sponsor-form');
const partnerSelect = document.getElementById('partner-select');
const partnerDetailsBlock = document.getElementById('partner-details-block');
const paymentDetailsBlock = document.getElementById('payment-details-block');
const playerAreaInput = document.getElementById('player-area-input');
const playerLevelSelect = document.getElementById('player-level-select');

const DEFAULT_KARACHI_AREAS = [
  'DHA',
  'Clifton',
  'Gulshan-e-Iqbal',
  'PECHS',
  'North Nazimabad',
  'Bahadurabad',
  'Gulistan-e-Johar',
  'Karsaz'
];

const FLIGHT_SPECS = {
  Beginner: {
    label: 'Beginner',
    bracket: 'Round-Robin Social Pools -> Plate & Main Finals',
    pace: '3 Guaranteed Pool Matches · Welcoming Rally Pace'
  },
  Intermediate: {
    label: 'Intermediate',
    bracket: '4-Player Pools -> Knockout Quarterfinals',
    pace: '3 Guaranteed Pool Matches · 21-Pt Standard Scoring'
  },
  Advanced: {
    label: 'Advanced',
    bracket: 'Seeded Championship Pools -> Umpired Finals Under Lights',
    pace: 'Best-of-3 Knockout Rounds · Title Trophy & Prize Pool'
  }
};

const SPONSOR_TIERS_INFO = {
  'Title Partner': {
    badge: 'EXCLUSIVE CATEGORY RIGHTS · 1 SLOT',
    title: 'Title Partner — PKR 25,000',
    desc: 'Headline naming rights (“Karachi Open presented by Your Brand”) with center-court dominance across all 5 evenings and finals trophy handoff.',
    footprint: 'Primary Backdrop + On-Ground Booth + Sampling Table',
    digital: 'Dedicated Reel Spotlight + Watermark on Match Highlights',
    reach: '32+ Players · 80–150 Spectators · Karachi Club Shares',
    risk: 'PKR 0 Today · Pay Only After Demand Locks',
    note: 'Includes verified post-demand Karachi player breakdown before you confirm.',
    cta: 'Hold Title Partner Interest (PKR 0 Today)'
  },
  'Gold Partner': {
    badge: 'FEATURED PARTNER · 4 SLOTS',
    title: 'Gold Partner — PKR 10,000',
    desc: 'High-visibility courtside branding across all five tournament days, tagged match highlights, and direct product/voucher drops in every player kit.',
    footprint: 'Featured Court Banner + Event-Day Display Corner',
    digital: 'Tagged Mentions Across Match Reels & Photo Packs',
    reach: '32+ Active Players + Weekend Finals Crowd',
    risk: 'PKR 0 Today · Non-Binding Category Hold',
    note: 'Ideal for cafes, sports shops, gyms, and growing local consumer brands.',
    cta: 'Hold Gold Partner Interest (PKR 0 Today)'
  },
  'Community Partner': {
    badge: 'COMMUNITY BACKER · 10 SLOTS',
    title: 'Community Partner — PKR 5,000',
    desc: 'Back grassroots Karachi badminton and put your brand voucher or giveaway directly into every player’s hands at check-in.',
    footprint: 'Official Partner Wall + Check-In Desk Voucher Drop',
    digital: 'Partner Group Feature + Post-Event Photo Pack Mention',
    reach: 'Direct Hand-to-Hand Reach Across 32+ Karachi Players',
    risk: 'PKR 0 Today · Non-Binding Hold',
    note: 'Zero upfront invoice — confirm only after venue and dates are locked.',
    cta: 'Hold Community Partner Interest (PKR 0 Today)'
  },
  'Supporting Partner': {
    badge: 'NEIGHBORHOOD SUPPORTER · 10 SLOTS',
    title: 'Supporting Partner — PKR 2,500',
    desc: 'A lightweight, high-goodwill entry point for local businesses that want to support Karachi’s first community-backed open.',
    footprint: 'Official Supporter Wall Placement at Venue',
    digital: 'Group Thank-You Post + Story Tag + Founding Badge',
    reach: 'Karachi Badminton Groups & Event Attendees',
    risk: 'PKR 0 Today · Zero Commitment Today',
    note: 'Great for neighborhood studios, stringing shops, and local food spots.',
    cta: 'Hold Supporting Partner Interest (PKR 0 Today)'
  },
  'Product / service contribution': {
    badge: 'IN-KIND / BARTER PARTNER · FLEXIBLE',
    title: 'Product or Service Partner — Custom Value',
    desc: 'Contribute shuttlecocks, chilled hydration, energy snacks, player tees, physio recovery, photography, or discount vouchers instead of cash.',
    footprint: 'Courtside Hydration / Gear / Recovery Activation',
    digital: 'Tagged Reels, Player Shoutouts & Partner Wall Credit',
    reach: 'Direct Product Trial With 32+ Players & Spectators',
    risk: 'PKR 0 Cash · Confirmed Only Once Venue Locks',
    note: 'Tell us what you can supply and we will match your exposure tier.',
    cta: 'Offer In-Kind / Product Support (PKR 0 Today)'
  }
};

let selectedAreaChip = '';
let selectedFlight = 'Intermediate';
let selectedQuickFormat = 'Singles';
let selectedSimTier = 'Title Partner';
let hasAnimatedInitialPulse = false;

const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let liveAvailability = {
  mode: 'demo_preview',
  settings: {
    registration_mode: 'interest',
    event_dates_label: 'Dates TBC · 5-Day Event',
    venue_name: 'Indoor Venue, Karachi (TBC)',
    entry_fee_pkr: 1000,
    winner_prize_pkr: 15000,
    max_players: 32,
    max_doubles_teams: 16,
    organizer_phone: '03161412633',
    organizer_email: 'codingwithrazi@gmail.com',
    payment_instructions: ''
  },
  counts: {
    total_interest_and_bookings: 0,
    reserved_slots: 0,
    confirmed_players: 0,
    waitlisted_players: 0,
    remaining_slots: 32,
    is_full: false
  },
  demand: {
    player_count: 0,
    player_target: 32,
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

function flashField(el) {
  if (!el) return;
  el.classList.remove('field-flash');
  void el.offsetWidth;
  el.classList.add('field-flash');
  window.setTimeout(() => el.classList.remove('field-flash'), 1250);
}

function animateTextCounter(el, targetValue, formatter) {
  if (!el) return;
  const target = Number(targetValue || 0);
  if (prefersReducedMotion || target === 0) {
    el.textContent = formatter(target);
    el.dataset.lastCount = String(target);
    return;
  }
  const start = Number(el.dataset.lastCount || 0);
  if (start === target) {
    el.textContent = formatter(target);
    return;
  }
  const duration = 620;
  const startTime = performance.now();
  function frame(now) {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);
    el.textContent = formatter(current);
    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      el.textContent = formatter(target);
      el.dataset.lastCount = String(target);
    }
  }
  requestAnimationFrame(frame);
}

function triggerMeterBump() {
  const pulseCard = document.getElementById('demand-pulse-card');
  const capWidget = document.getElementById('capacity-widget');
  [pulseCard, capWidget].forEach(el => {
    if (!el) return;
    el.classList.remove('is-bumped');
    void el.offsetWidth;
    el.classList.add('is-bumped');
  });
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

function scrollToRegisterAndFocus(focusSelector) {
  const registerEl = document.getElementById('register');
  if (registerEl) {
    registerEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  }
  if (focusSelector) {
    window.setTimeout(() => {
      const target = document.querySelector(focusSelector);
      if (target && typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true });
        } catch {
          target.focus();
        }
      }
    }, 360);
  }
}

tabs.forEach(tab => tab.addEventListener('click', () => activatePanel(tab.dataset.panel)));

function preselectSponsorTier(tier) {
  if (tierSelect && tier) {
    const option = [...tierSelect.options].find(o => o.textContent.startsWith(tier));
    if (option) tierSelect.value = option.value;
    flashField(tierSelect);
  }
  activatePanel('sponsor-panel');
}

document.querySelectorAll('[data-tier]').forEach(link => {
  link.addEventListener('click', () => {
    const tier = link.dataset.tier;
    if (SPONSOR_TIERS_INFO[tier]) renderSponsorSimulator(tier);
    preselectSponsorTier(tier);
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

/* ============================================================
   UPGRADE 1: HERO VIDEO LIFECYCLE & REEL TOGGLE
   ============================================================ */
function initHeroVideo() {
  const video = document.getElementById('hero-video');
  const toggleBtn = document.getElementById('reel-toggle');
  const heroSection = document.getElementById('about');
  if (!video || !toggleBtn) return;

  let userPaused = prefersReducedMotion;

  function syncToggleUi(isPaused) {
    toggleBtn.setAttribute('aria-pressed', String(isPaused));
    toggleBtn.setAttribute('aria-label', isPaused ? 'Play background rally video' : 'Pause background rally video');
    const icon = toggleBtn.querySelector('.reel-toggle-icon');
    const label = toggleBtn.querySelector('.reel-toggle-text');
    if (icon) icon.textContent = isPaused ? '▶' : '❚❚';
    if (label) label.textContent = isPaused ? 'PLAY REEL' : 'PAUSE REEL';
    video.classList.toggle('is-paused', isPaused);
  }

  if (prefersReducedMotion) {
    video.pause();
    syncToggleUi(true);
  } else {
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        syncToggleUi(true);
      });
    }
  }

  toggleBtn.addEventListener('click', () => {
    if (video.paused) {
      userPaused = false;
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      syncToggleUi(false);
    } else {
      userPaused = true;
      video.pause();
      syncToggleUi(true);
    }
  });

  if ('IntersectionObserver' in window && heroSection) {
    const heroObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (userPaused) return;
          if (entry.isIntersecting) {
            const p = video.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
            syncToggleUi(false);
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.1 }
    );
    heroObserver.observe(heroSection);
  }
}

/* ============================================================
   UPGRADE 3: SCROLL CHOREOGRAPHY & HEADER ELEVATION
   ============================================================ */
function initScrollChoreography() {
  const nodes = [...document.querySelectorAll('[data-reveal]')];
  let observer = null;

  function revealInOrAboveViewport() {
    const cutoff = window.innerHeight * 0.98;
    nodes.forEach(node => {
      if (node.classList.contains('is-visible')) return;
      const rect = node.getBoundingClientRect();
      if (rect.top <= cutoff) {
        node.classList.add('is-visible');
        if (observer) observer.unobserve(node);
      }
    });
  }

  const onScroll = () => {
    document.body.classList.toggle('is-scrolled', window.scrollY > 18);
    revealInOrAboveViewport();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', revealInOrAboveViewport, { passive: true });
  window.addEventListener('hashchange', () => window.setTimeout(revealInOrAboveViewport, 120));

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    nodes.forEach(node => node.classList.add('is-visible'));
    onScroll();
    return;
  }

  document.documentElement.classList.add('js-motion');
  observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01, rootMargin: '0px 0px -12px 0px' }
  );

  nodes.forEach(node => observer.observe(node));
  onScroll();
}

/* ============================================================
   UPGRADE 2: INTERACTIVE KARACHI AREA VOTE CHIPS & MILESTONES
   ============================================================ */
function selectKarachiArea(areaName) {
  selectedAreaChip = areaName;
  document.querySelectorAll('.area-chip-btn').forEach(btn => {
    btn.classList.toggle('is-selected', btn.dataset.selectArea === areaName);
  });
  activatePanel('player-panel');
  if (playerAreaInput) {
    playerAreaInput.value = areaName;
    flashField(playerAreaInput);
  }
  showToast(`${areaName} selected — add your name below to cast your venue vote!`);
  scrollToRegisterAndFocus('#player-form input[name="name"]');
}

function renderAreaVoteChips(topAreas) {
  const pulseAreaChips = document.getElementById('pulse-area-chips');
  if (!pulseAreaChips) return;

  const countsMap = new Map();
  if (Array.isArray(topAreas)) {
    topAreas.forEach(item => {
      if (item && item.area) countsMap.set(item.area, Number(item.count || 0));
    });
  }

  const orderedAreas = [];
  const seen = new Set();

  // Put areas with active votes first
  if (Array.isArray(topAreas)) {
    topAreas.forEach(item => {
      if (item && item.area && !seen.has(item.area)) {
        seen.add(item.area);
        orderedAreas.push({ area: item.area, count: Number(item.count || 0) });
      }
    });
  }
  // Fill remaining popular Karachi badminton neighborhoods so visitors can always tap their area
  DEFAULT_KARACHI_AREAS.forEach(area => {
    if (!seen.has(area) && orderedAreas.length < 8) {
      seen.add(area);
      orderedAreas.push({ area, count: countsMap.get(area) || 0 });
    }
  });

  pulseAreaChips.innerHTML = orderedAreas
    .map(item => {
      const activeClass = selectedAreaChip === item.area ? ' is-selected' : '';
      const countBadge = item.count > 0 ? `<span class="area-chip-count">${item.count}</span>` : '';
      return `<button type="button" class="area-chip area-chip-btn${activeClass}" data-select-area="${escapeHtml(item.area)}">${escapeHtml(item.area)}${countBadge}</button>`;
    })
    .join('');

  pulseAreaChips.querySelectorAll('.area-chip-btn').forEach(btn => {
    btn.addEventListener('click', () => selectKarachiArea(btn.dataset.selectArea));
  });
}

function updateMilestones(playerCount, playerTarget) {
  const m1 = document.getElementById('milestone-tier-1');
  const m2 = document.getElementById('milestone-tier-2');
  const m3 = document.getElementById('milestone-tier-3');
  const nextGoalEl = document.getElementById('pulse-next-goal');

  const t1 = Math.max(1, Math.round(playerTarget * 0.25));
  const t2 = Math.max(2, Math.round(playerTarget * 0.5));
  const t3 = Math.max(4, playerTarget);

  if (m1) {
    m1.classList.toggle('is-unlocked', playerCount >= t1);
    m1.dataset.target = String(t1);
    const strong = m1.querySelector('strong');
    if (strong) strong.textContent = String(t1);
  }
  if (m2) {
    m2.classList.toggle('is-unlocked', playerCount >= t2);
    m2.dataset.target = String(t2);
    const strong = m2.querySelector('strong');
    if (strong) strong.textContent = String(t2);
  }
  if (m3) {
    m3.classList.toggle('is-unlocked', playerCount >= t3);
    m3.dataset.target = String(t3);
    const strong = m3.querySelector('strong');
    if (strong) strong.textContent = String(t3);
  }

  if (!nextGoalEl) return;
  if (playerCount >= t3) {
    nextGoalEl.innerHTML = `<strong>Goal unlocked (${playerCount}/${t3}):</strong> Court &amp; dates locking next — join now for priority access.`;
  } else if (playerCount >= t2) {
    const left = t3 - playerCount;
    nextGoalEl.innerHTML = `<strong>Sponsor Deck Live ✓</strong> · Only ${left} player${left === 1 ? '' : 's'} away from locking the court &amp; dates!`;
  } else if (playerCount >= t1) {
    const left = t2 - playerCount;
    nextGoalEl.innerHTML = `<strong>Venue Shortlist Unlocked ✓</strong> · ${left} more player${left === 1 ? '' : 's'} to trigger the verified Sponsor Deck.`;
  } else {
    const left = t1 - playerCount;
    nextGoalEl.innerHTML = `<strong>Next unlock:</strong> ${left} player${left === 1 ? '' : 's'} to reach Milestone 1 (Venue Shortlist in the leading Karachi area).`;
  }
}

/* ============================================================
   UPGRADE 4: INTERACTIVE SKILL-FLIGHT & FORMAT PICKER
   ============================================================ */
function renderFlightPreview() {
  const spec = FLIGHT_SPECS[selectedFlight] || FLIGHT_SPECS.Intermediate;
  const bracketEl = document.getElementById('flight-spec-bracket');
  const paceEl = document.getElementById('flight-spec-pace');
  const ctaLabelEl = document.getElementById('flight-cta-label');

  document.querySelectorAll('.flight-item[data-flight]').forEach(btn => {
    const active = btn.dataset.flight === selectedFlight;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('.format-pill[data-quick-format]').forEach(btn => {
    const active = btn.dataset.quickFormat === selectedQuickFormat;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (bracketEl) bracketEl.textContent = spec.bracket;
  if (paceEl) paceEl.textContent = spec.pace;
  if (ctaLabelEl) ctaLabelEl.textContent = `Lock ${spec.label} · ${selectedQuickFormat} Interest`;
}

function initFlightExplorer() {
  document.querySelectorAll('.flight-item[data-flight]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedFlight = btn.dataset.flight;
      renderFlightPreview();
    });
  });

  document.querySelectorAll('.format-pill[data-quick-format]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedQuickFormat = btn.dataset.quickFormat;
      renderFlightPreview();
    });
  });

  const jumpBtn = document.getElementById('flight-jump-cta');
  if (jumpBtn) {
    jumpBtn.addEventListener('click', () => {
      activatePanel('player-panel');
      if (playerLevelSelect) {
        playerLevelSelect.value = selectedFlight;
        flashField(playerLevelSelect);
      }
      const formatRadio = playerForm.querySelector(`input[name="format"][value="${selectedQuickFormat}"]`);
      if (formatRadio) {
        formatRadio.checked = true;
        syncPartnerVisibility();
      }
      showToast(`${selectedFlight} (${selectedQuickFormat}) pre-selected in the form below!`);
      scrollToRegisterAndFocus('#player-form input[name="name"]');
    });
  }

  renderFlightPreview();
}

/* ============================================================
   UPGRADE 5: INTERACTIVE SPONSOR EXPOSURE SIMULATOR
   ============================================================ */
function renderSponsorSimulator(tierKey) {
  const key = SPONSOR_TIERS_INFO[tierKey] ? tierKey : 'Title Partner';
  selectedSimTier = key;
  const info = SPONSOR_TIERS_INFO[key];

  document.querySelectorAll('.sim-tab[data-sim-tier]').forEach(btn => {
    const active = btn.dataset.simTier === key;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.tier-card[data-tier-card]').forEach(card => {
    card.classList.toggle('is-highlighted', card.dataset.tierCard === key);
  });

  let badgeText = info.badge;
  if (Array.isArray(liveAvailability.sponsor_tiers)) {
    const liveTier = liveAvailability.sponsor_tiers.find(t => t.tier === key);
    if (liveTier) {
      badgeText =
        liveTier.remaining > 0
          ? `${key.toUpperCase()} · ${liveTier.remaining} OF ${liveTier.cap} SLOTS OPEN`
          : `${key.toUpperCase()} · WAITLIST OPEN`;
    }
  }

  const maxPlayers = Number(liveAvailability.settings?.max_players || 32);
  const spectatorBand = maxPlayers <= 36 ? '80–150' : '150–250';
  const reachText = info.reach
    .replace(/\b\d+\+ Players/g, `${maxPlayers}+ Players`)
    .replace(/\b\d+\+ Active Players/g, `${maxPlayers}+ Active Players`)
    .replace(/\b\d+\+ Karachi Players/g, `${maxPlayers}+ Karachi Players`)
    .replace(/80–150 Spectators|150–250 Spectators/g, `${spectatorBand} Spectators`);

  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('sim-tier-badge', badgeText);
  set('sim-tier-title', info.title);
  set('sim-tier-desc', info.desc);
  set('sim-footprint', info.footprint);
  set('sim-digital', info.digital);
  set('sim-reach', reachText);
  set('sim-risk', info.risk);
  set('sim-foot-note', info.note);
  set('sim-cta-label', info.cta);
}

function initSponsorSimulator() {
  document.querySelectorAll('.sim-tab[data-sim-tier]').forEach(btn => {
    btn.addEventListener('click', () => renderSponsorSimulator(btn.dataset.simTier));
  });

  const holdBtn = document.getElementById('sim-hold-cta');
  if (holdBtn) {
    holdBtn.addEventListener('click', () => {
      preselectSponsorTier(selectedSimTier);
      showToast(`${selectedSimTier} selected — zero commitment today.`);
      scrollToRegisterAndFocus('#sponsor-form input[name="business"]');
    });
  }

  renderSponsorSimulator(selectedSimTier);
}

/* ============================================================
   LIVE AVAILABILITY & DEMAND PULSE RENDERING
   ============================================================ */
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
    animateTextCounter(heroPlayersStat, c.remaining_slots, n => `${n} / ${s.max_players}`);
    heroSlotsLabel.textContent = 'PLAYER SPOTS LEFT';
    heroFeeStat.textContent = formatPkr(s.entry_fee_pkr);
    heroFeeLabel.textContent = 'ENTRY FEE';
  } else {
    animateTextCounter(heroPlayersStat, d.player_count, n => `${n} / ${d.player_target}`);
    heroSlotsLabel.textContent = 'PLAYERS IN SO FAR';
    heroFeeStat.textContent = 'PKR 0';
    heroFeeLabel.textContent = 'DUE TODAY';
  }
  animateTextCounter(heroSponsorsStat, d.sponsor_interest_count, n => String(n));
  heroSponsorsLabel.textContent = d.sponsor_interest_count === 1 ? 'BRAND INTERESTED' : 'BRANDS INTERESTED';

  const pulseKicker = document.getElementById('pulse-kicker');
  if (pulseKicker) {
    pulseKicker.textContent = `ROAD TO ${d.player_target} · LIVE DEMAND PULSE`;
  }
  document.querySelectorAll('[data-ticker-goal]').forEach(el => {
    el.textContent = `${s.max_players}-PLAYER LAUNCH GOAL`;
  });
  document.querySelectorAll('[data-target-players]').forEach(el => {
    el.textContent = String(s.max_players);
  });
  const sponsorAudienceStat = document.getElementById('sponsor-audience-stat');
  if (sponsorAudienceStat) {
    const spectatorBand = s.max_players <= 36 ? '80–150' : '150–250';
    sponsorAudienceStat.textContent = `${s.max_players}+ players & ${spectatorBand} spectators`;
  }

  const pulseStatusTag = document.getElementById('pulse-status-tag');
  const pulseRatio = document.getElementById('pulse-player-ratio');
  const pulsePct = document.getElementById('pulse-player-pct');
  const pulseFill = document.getElementById('pulse-meter-fill');
  const pulseSingles = document.getElementById('pulse-singles');
  const pulseDoubles = document.getElementById('pulse-doubles');
  const pulseEither = document.getElementById('pulse-either');
  const pulseSponsors = document.getElementById('pulse-sponsors');
  const pulseFootNote = document.getElementById('pulse-foot-note');

  animateTextCounter(pulseRatio, d.player_count, n => `${n} / ${d.player_target}`);
  pulsePct.textContent =
    d.player_count === 0
      ? `Be among the first ${d.player_target} founding players`
      : `${d.player_progress_pct}% toward ${d.player_target}-player launch goal`;
  pulseFill.style.width = `${Math.max(6, d.player_progress_pct)}%`;

  animateTextCounter(pulseSingles, d.formats?.Singles ?? 0, n => String(n));
  animateTextCounter(pulseDoubles, d.formats?.Doubles ?? 0, n => String(n));
  animateTextCounter(pulseEither, d.formats?.Either ?? 0, n => String(n));
  animateTextCounter(pulseSponsors, d.sponsor_interest_count ?? 0, n => String(n));

  updateMilestones(d.player_count, d.player_target);
  renderAreaVoteChips(d.top_areas);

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

  hasAnimatedInitialPulse = true;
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
    submitBtn.innerHTML = slotsLeft > 0 ? 'Reserve player slot <span aria-hidden="true">↗</span>' : 'Join player waitlist <span aria-hidden="true">↗</span>';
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
    submitBtn.innerHTML = 'Join player waitlist <span aria-hidden="true">↗</span>';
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
    announcementText.textContent = `EDITION 01 DEMAND CHECK · ZERO PAYMENT TODAY · ${c.total_interest_and_bookings} / ${s.max_players} PLAYERS IN`;
    announcementCta.innerHTML = 'Add your name <span aria-hidden="true">↗</span>';
    pill.textContent = 'FREE DEMAND CHECK OPEN';
    modeCopy.textContent =
      'This is a free demand check — zero payment today. Add your name in 30 seconds to get a unique KBO Founding Player Pass and 48-hour priority access once Karachi hits target.';
    kicker.textContent = 'PLAYER DEMAND CHECK · FREE';
    heading.innerHTML = 'Count me in for<br>Karachi Open 01.';
    feeLabel.textContent = `Count me in if Edition 01 launches at an estimated entry fee of ${feeStr} (zero payment due today).`;
    submitBtn.innerHTML = 'Claim Founding Player Pass <span aria-hidden="true">↗</span>';
    legal.textContent = 'Free demand check — no payment today. You’ll get an instant KBO Founding Player Pass and a 1-tap WhatsApp invite for your badminton group.';
    capacityLabel.textContent = 'LAUNCH DEMAND GOAL';
    capacityValue.textContent = `${c.total_interest_and_bookings} / ${s.max_players} players in`;
    capacityMeta.textContent = `Est. fee ${feeStr} (paid only if we launch) · ${s.venue_name}`;
    zeroRiskNote.hidden = false;
    paymentDetailsBlock.hidden = true;
    playerControls.forEach(el => (el.disabled = false));
  }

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
    renderSponsorSimulator(selectedSimTier);
  }
}

async function loadAvailability(options = {}) {
  try {
    const res = await fetch('/api/availability', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (data.ok) {
      renderAvailability(data);
      if (options.bump) triggerMeterBump();
    }
  } catch {
    if (!hasAnimatedInitialPulse) renderAreaVoteChips([]);
  }
}

/* ============================================================
   UPGRADE 6: FOUNDING PLAYER PASS & PARTNER HOLD PASS
   ============================================================ */
function renderPassCard(
  container,
  { passTitle, serialLabel, code, holderName, metaPills, summary, organizerPhone, waText, groupShareText, groupShareLabel }
) {
  container.classList.remove('is-error');
  container.classList.add('show');
  const waUrl = `https://wa.me/${toWaNumber(organizerPhone)}?text=${encodeURIComponent(waText)}`;
  const shareUrl = groupShareText ? `https://wa.me/?text=${encodeURIComponent(groupShareText)}` : '';
  const pillsHtml = (metaPills || [])
    .filter(Boolean)
    .map(p => `<span>${escapeHtml(p)}</span>`)
    .join('');

  container.innerHTML = `
    <div class="pass-card">
      <div class="pass-top-bar">
        <span>${escapeHtml(passTitle)}</span>
        <span>KARACHI OPEN · EDITION 01</span>
      </div>
      <div class="pass-body">
        <div class="pass-identity">
          <div>
            <div class="pass-code">${escapeHtml(code)}</div>
            <div class="pass-holder">${escapeHtml(holderName)}</div>
          </div>
          <span class="pass-serial">${escapeHtml(serialLabel)}</span>
        </div>
        ${pillsHtml ? `<div class="pass-meta-pills">${pillsHtml}</div>` : ''}
        <div class="pass-divider"></div>
        <div class="pass-summary">${escapeHtml(summary)}</div>
        <div class="receipt-actions">
          ${
            shareUrl
              ? `<a class="receipt-btn share" href="${shareUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(groupShareLabel || 'Share on WhatsApp')} ↗</a>`
              : ''
          }
          <a class="receipt-btn" href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp Organizer ↗</a>
          <button type="button" class="receipt-btn secondary" data-copy-code="${escapeHtml(code)}">Copy Pass Code</button>
        </div>
      </div>
    </div>
  `;

  const copyBtn = container.querySelector('[data-copy-code]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = 'Copied ✓';
        showToast(`Pass code ${code} copied to clipboard.`);
      } catch {
        showToast(`Your pass code is ${code}`);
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
  submitBtn.textContent = 'Issuing your Founding Player Pass…';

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
    const levelLabel = b.skill_level || payload.level || 'Open Flight';
    const nextFoundingNumber = Math.max(1, Number(liveAvailability.demand?.player_count || 0) + 1);
    const serialMap = {
      new: `FOUNDING PLAYER #${nextFoundingNumber}`,
      pending_payment: 'SPOT RESERVED · PENDING PAYMENT',
      waitlisted: 'PRIORITY WAITLIST',
      confirmed: 'CONFIRMED ENTRY'
    };
    const serialLabel = serialMap[b.booking_status] || b.booking_status.toUpperCase();
    const feeStr = formatPkr(data.entry_fee_pkr);
    const summary =
      b.booking_status === 'pending_payment'
        ? `Your ${b.play_format} slot is temporarily held. Share pass code ${b.booking_code} with your ${feeStr} payment reference on WhatsApp to confirm.`
        : b.booking_status === 'waitlisted'
          ? `You’re on the priority waitlist (${b.play_format}). Keep pass ${b.booking_code} — we’ll WhatsApp you if a court slot opens.`
          : `Zero payment today — your ${areaLabel} venue vote just pushed Karachi closer to the ${liveAvailability.settings.max_players}-player launch lock. Forward your pass link to your badminton group so Edition 01 unlocks faster!`;

    const siteUrl = getShareSiteUrl();
    const groupShareText = `Just claimed my Founding Player Pass (${b.booking_code}) for the Karachi Badminton Open (Edition 01) demand check! Zero payment today — skill-grouped Singles & Doubles, est. ${feeStr} entry, PKR ${Number(liveAvailability.settings.winner_prize_pkr || 15000).toLocaleString('en-PK')} target prize. I voted for ${areaLabel} — add your name in 30s so Karachi unlocks the indoor court: ${siteUrl}`;

    renderPassCard(msgEl, {
      passTitle: 'FOUNDING PLAYER PASS · PKR 0 DUE TODAY',
      serialLabel,
      code: b.booking_code,
      holderName: b.full_name,
      metaPills: [`AREA VOTE: ${areaLabel}`, `FORMAT: ${b.play_format}`, `FLIGHT: ${levelLabel}`],
      summary,
      organizerPhone: data.organizer_phone,
      waText: `Salam! I claimed my Founding Player Pass for Karachi Badminton Open Edition 01 (${b.play_format}, ${levelLabel}, ${areaLabel}). Name: ${b.full_name}, Pass: ${b.booking_code}.`,
      groupShareText,
      groupShareLabel: 'Invite Badminton Group (WhatsApp)'
    });

    playerForm.reset();
    syncPartnerVisibility();
    showToast(`Founding Player Pass issued · ${b.booking_code}`);
    loadAvailability({ bump: true });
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
  submitBtn.textContent = 'Logging non-binding partner hold…';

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
    renderPassCard(msgEl, {
      passTitle: 'FOUNDING PARTNER HOLD · NON-BINDING',
      serialLabel: 'PKR 0 DUE TODAY',
      code: s.reference_code,
      holderName: s.business_name,
      metaPills: [`CONTACT: ${s.contact_name}`, `TIER: ${s.tier_selected}`],
      summary: `Non-binding category hold logged for ${s.business_name}. Zero commitment today — we’ll share verified Karachi player numbers and venue details on WhatsApp once demand hits target.`,
      organizerPhone: data.organizer_phone,
      waText: `Salam! We registered non-binding sponsorship interest for Karachi Badminton Open on behalf of ${s.business_name} (${s.tier_selected}). Ref: ${s.reference_code}.`,
      groupShareText: `Take a look at Karachi Badminton Open (Edition 01) — affordable local sponsorship tiers (PKR 2,500–25,000, zero payment until player demand locks): ${siteUrl}#sponsors`,
      groupShareLabel: 'Share Brief With Team (WhatsApp)'
    });

    sponsorForm.reset();
    showToast(`Partner hold logged · ${s.reference_code}`);
    loadAvailability({ bump: true });
  } catch {
    renderFormError(msgEl, 'Network error while submitting. Please check your connection and try again.');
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

// Initialize interactive modules
initHeroVideo();
initScrollChoreography();
initFlightExplorer();
initSponsorSimulator();
renderAreaVoteChips([]);
loadAvailability();
