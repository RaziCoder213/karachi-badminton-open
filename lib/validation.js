// Input validation, Pakistani WhatsApp phone normalization, and domain enums.

export const AGE_GROUPS = ['Under 18', '18–24', '25–34', '35–44', '45+'];
export const PLAY_FORMATS = ['Singles', 'Doubles', 'Either'];
export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const PARTNER_STATUSES = ['Not applicable', 'Yes', 'No, help me find one'];
export const BOOKING_STATUSES = [
  'new',
  'contacted',
  'pending_payment',
  'confirmed',
  'waitlisted',
  'checked_in',
  'cancelled'
];
export const PAYMENT_STATUSES = ['unpaid', 'submitted', 'verified', 'waived'];
export const PAYMENT_METHODS = ['none', 'easypaisa', 'jazzcash', 'bank_transfer', 'cash'];
export const SPONSOR_STATUSES = ['new', 'contacted', 'negotiating', 'confirmed', 'declined'];
export const REGISTRATION_MODES = ['interest', 'booking_open', 'waitlist_only', 'closed'];

export const SPONSOR_TIERS = [
  'Title Partner — PKR 25,000',
  'Gold Partner — PKR 10,000',
  'Community Partner — PKR 5,000',
  'Supporting Partner — PKR 2,500',
  'Custom cash sponsorship',
  'Product / service contribution',
  'Not sure yet — discuss options'
];

export const SPONSOR_TIER_CAPS = {
  'Title Partner': 1,
  'Gold Partner': 4,
  'Community Partner': 10,
  'Supporting Partner': 10
};

export function estimateTierValuePkr(tierSelected) {
  const t = String(tierSelected || '').toLowerCase();
  if (t.startsWith('title partner')) return 25000;
  if (t.startsWith('gold partner')) return 10000;
  if (t.startsWith('community partner')) return 5000;
  if (t.startsWith('supporting partner')) return 2500;
  return 0;
}

export function cleanText(value, maxLen = 160) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

export function cleanMultiline(value, maxLen = 1000) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

/**
 * Normalizes Pakistani mobile/WhatsApp numbers to E.164 (+923XXXXXXXXX)
 * and accepts valid international E.164 numbers (+XXXXXXXXXX).
 */
export function normalizePakistanPhone(raw) {
  const input = String(raw || '').trim();
  if (!input) return null;

  const hasPlus = input.startsWith('+');
  const digits = input.replace(/\D/g, '');
  if (!digits) return null;

  // Pakistani mobile patterns:
  // 03161412633 -> +923161412633
  if (/^03\d{9}$/.test(digits)) {
    return `+92${digits.slice(1)}`;
  }
  // 3161412633 -> +923161412633
  if (/^3\d{9}$/.test(digits)) {
    return `+92${digits}`;
  }
  // 923161412633 or 00923161412633 -> +923161412633
  if (/^923\d{9}$/.test(digits)) {
    return `+${digits}`;
  }
  if (/^00923\d{9}$/.test(digits)) {
    return `+${digits.slice(2)}`;
  }

  // Fallback for valid international WhatsApp numbers (+1..., +44..., +971...)
  if (hasPlus && digits.length >= 10 && digits.length <= 15) {
    return `+${digits}`;
  }

  return null;
}

export function isValidEmail(raw) {
  const v = String(raw || '').trim();
  if (!v) return true; // optional unless explicitly checked
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 160;
}

export function validatePlayerBooking(body = {}) {
  // Honeypot trap for automated spam bots
  if (cleanText(body.website || body.company_url, 120)) {
    return { ok: false, isSpam: true, error: 'Unable to process submission.' };
  }

  const fullName = cleanText(body.full_name ?? body.name, 100);
  const phone = normalizePakistanPhone(body.whatsapp_phone ?? body.phone);
  const email = cleanText(body.email, 160).toLowerCase();
  const ageGroup = cleanText(body.age_group ?? body.ageGroup, 40);
  const karachiArea = cleanText(body.karachi_area ?? body.area, 100);
  const playFormat = cleanText(body.play_format ?? body.format, 30);
  const skillLevel = cleanText(body.skill_level ?? body.level, 30);
  const partnerStatusRaw = cleanText(body.partner_status ?? body.partner, 40) || 'Not applicable';
  const partnerName = cleanText(body.partner_name ?? body.partnerName, 100);
  const partnerPhoneRaw = cleanText(body.partner_phone ?? body.partnerPhone, 40);
  const feeAcknowledged = Boolean(
    body.fee_acknowledged === true ||
      body.feeInterest === true ||
      body.feeInterest === 'on' ||
      body.feeInterest === 'true'
  );
  const paymentMethodRaw = cleanText(body.payment_method ?? body.paymentMethod, 30) || 'none';
  const paymentReference = cleanText(body.payment_reference ?? body.paymentReference, 80);

  const errors = [];
  if (fullName.length < 2) errors.push('Please enter your full name.');
  if (!phone) errors.push('Please enter a valid Pakistani WhatsApp number (e.g. 03XX XXXXXXX or +92 3XX XXXXXXX).');
  if (email && !isValidEmail(email)) errors.push('Please enter a valid email address.');
  if (!AGE_GROUPS.includes(ageGroup)) errors.push('Please select a valid age group.');
  if (karachiArea.length < 2) errors.push('Please enter your area in Karachi.');
  if (!PLAY_FORMATS.includes(playFormat)) errors.push('Please choose Singles, Doubles, or Either.');
  if (!SKILL_LEVELS.includes(skillLevel)) errors.push('Please select your playing level.');
  if (!PARTNER_STATUSES.includes(partnerStatusRaw)) errors.push('Invalid doubles partner selection.');
  if (!feeAcknowledged) errors.push('Please confirm the entry fee acknowledgement.');
  if (!PAYMENT_METHODS.includes(paymentMethodRaw)) errors.push('Invalid payment method selected.');

  let normalizedPartnerPhone = null;
  if (partnerPhoneRaw) {
    normalizedPartnerPhone = normalizePakistanPhone(partnerPhoneRaw);
    if (!normalizedPartnerPhone) {
      errors.push('Please enter a valid WhatsApp number for your doubles partner.');
    }
  }

  if (errors.length) {
    return { ok: false, error: errors[0], errors };
  }

  return {
    ok: true,
    data: {
      full_name: fullName,
      whatsapp_phone: phone,
      email: email || null,
      age_group: ageGroup,
      karachi_area: karachiArea,
      play_format: playFormat,
      skill_level: skillLevel,
      partner_status: partnerStatusRaw,
      partner_name: partnerName || null,
      partner_phone: normalizedPartnerPhone,
      fee_acknowledged: feeAcknowledged,
      payment_method: paymentMethodRaw,
      payment_reference: paymentReference || null
    }
  };
}

export function validateSponsorEnquiry(body = {}) {
  if (cleanText(body.website || body.company_url, 120)) {
    return { ok: false, isSpam: true, error: 'Unable to process submission.' };
  }

  const businessName = cleanText(body.business_name ?? body.business, 120);
  const contactName = cleanText(body.contact_name ?? body.contact, 100);
  const phone = normalizePakistanPhone(body.whatsapp_phone ?? body.phone);
  const category = cleanText(body.business_category ?? body.category, 80);
  const tier = cleanText(body.tier_selected ?? body.tier, 100);
  const contribution = cleanMultiline(body.contribution_notes ?? body.contribution, 800);

  const errors = [];
  if (businessName.length < 2) errors.push('Please enter your business or brand name.');
  if (contactName.length < 2) errors.push('Please enter the contact person name.');
  if (!phone) errors.push('Please enter a valid WhatsApp number (e.g. 03XX XXXXXXX or +92 3XX XXXXXXX).');
  if (category.length < 2) errors.push('Please select a business category.');
  if (tier.length < 2) errors.push('Please choose a partnership tier.');

  if (errors.length) {
    return { ok: false, error: errors[0], errors };
  }

  return {
    ok: true,
    data: {
      business_name: businessName,
      contact_name: contactName,
      whatsapp_phone: phone,
      business_category: category,
      tier_selected: tier,
      contribution_notes: contribution,
      estimated_value_pkr: estimateTierValuePkr(tier)
    }
  };
}

export function validateBookingPatch(body = {}) {
  const patch = {};

  if (body.booking_status !== undefined) {
    if (!BOOKING_STATUSES.includes(body.booking_status)) {
      return { ok: false, error: 'Invalid booking_status value.' };
    }
    patch.booking_status = body.booking_status;
  }

  if (body.payment_status !== undefined) {
    if (!PAYMENT_STATUSES.includes(body.payment_status)) {
      return { ok: false, error: 'Invalid payment_status value.' };
    }
    patch.payment_status = body.payment_status;
  }

  if (body.payment_method !== undefined) {
    if (!PAYMENT_METHODS.includes(body.payment_method)) {
      return { ok: false, error: 'Invalid payment_method value.' };
    }
    patch.payment_method = body.payment_method;
  }

  if (body.payment_reference !== undefined) {
    patch.payment_reference = cleanText(body.payment_reference, 80) || null;
  }

  if (body.admin_notes !== undefined) {
    patch.admin_notes = cleanMultiline(body.admin_notes, 1000);
  }

  if (body.partner_name !== undefined) {
    patch.partner_name = cleanText(body.partner_name, 100) || null;
  }

  if (body.partner_phone !== undefined) {
    const raw = cleanText(body.partner_phone, 40);
    if (!raw) {
      patch.partner_phone = null;
    } else {
      const normalized = normalizePakistanPhone(raw);
      if (!normalized) return { ok: false, error: 'Invalid partner WhatsApp number.' };
      patch.partner_phone = normalized;
    }
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid update fields provided.' };
  }

  return { ok: true, data: patch };
}

export function validateSponsorPatch(body = {}) {
  const patch = {};

  if (body.status !== undefined) {
    if (!SPONSOR_STATUSES.includes(body.status)) {
      return { ok: false, error: 'Invalid sponsor status value.' };
    }
    patch.status = body.status;
  }

  if (body.estimated_value_pkr !== undefined) {
    const num = Number(body.estimated_value_pkr);
    if (!Number.isFinite(num) || num < 0 || num > 10000000) {
      return { ok: false, error: 'Estimated PKR value must be a valid non-negative number.' };
    }
    patch.estimated_value_pkr = Math.round(num);
  }

  if (body.tier_selected !== undefined) {
    const tier = cleanText(body.tier_selected, 100);
    if (tier.length < 2) return { ok: false, error: 'Invalid tier selection.' };
    patch.tier_selected = tier;
  }

  if (body.admin_notes !== undefined) {
    patch.admin_notes = cleanMultiline(body.admin_notes, 1000);
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid update fields provided.' };
  }

  return { ok: true, data: patch };
}

export function validateSettingsPatch(body = {}) {
  const patch = {};

  if (body.registration_mode !== undefined) {
    if (!REGISTRATION_MODES.includes(body.registration_mode)) {
      return { ok: false, error: 'Invalid registration_mode value.' };
    }
    patch.registration_mode = body.registration_mode;
  }

  if (body.event_dates_label !== undefined) {
    const val = cleanText(body.event_dates_label, 120);
    if (val.length < 2) return { ok: false, error: 'Event dates label cannot be empty.' };
    patch.event_dates_label = val;
  }

  if (body.venue_name !== undefined) {
    const val = cleanText(body.venue_name, 140);
    if (val.length < 2) return { ok: false, error: 'Venue name cannot be empty.' };
    patch.venue_name = val;
  }

  if (body.entry_fee_pkr !== undefined) {
    const num = Number(body.entry_fee_pkr);
    if (!Number.isFinite(num) || num < 0 || num > 500000) {
      return { ok: false, error: 'Entry fee must be between 0 and 500,000 PKR.' };
    }
    patch.entry_fee_pkr = Math.round(num);
  }

  if (body.winner_prize_pkr !== undefined) {
    const num = Number(body.winner_prize_pkr);
    if (!Number.isFinite(num) || num < 0 || num > 5000000) {
      return { ok: false, error: 'Winner prize must be a valid non-negative PKR amount.' };
    }
    patch.winner_prize_pkr = Math.round(num);
  }

  if (body.max_players !== undefined) {
    const num = Number(body.max_players);
    if (!Number.isInteger(num) || num < 2 || num > 1000) {
      return { ok: false, error: 'Max players must be an integer between 2 and 1,000.' };
    }
    patch.max_players = num;
  }

  if (body.max_doubles_teams !== undefined) {
    const num = Number(body.max_doubles_teams);
    if (!Number.isInteger(num) || num < 2 || num > 500) {
      return { ok: false, error: 'Max doubles teams must be an integer between 2 and 500.' };
    }
    patch.max_doubles_teams = num;
  }

  if (body.organizer_phone !== undefined) {
    const val = cleanText(body.organizer_phone, 32);
    if (val.length < 7) return { ok: false, error: 'Organizer phone cannot be empty.' };
    patch.organizer_phone = val;
  }

  if (body.organizer_email !== undefined) {
    const val = cleanText(body.organizer_email, 160).toLowerCase();
    if (!val || !isValidEmail(val)) return { ok: false, error: 'Please enter a valid organizer email.' };
    patch.organizer_email = val;
  }

  if (body.payment_instructions !== undefined) {
    patch.payment_instructions = cleanMultiline(body.payment_instructions, 800);
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid settings fields provided.' };
  }

  return { ok: true, data: patch };
}
