import { checkRateLimit, getClientIp, methodNotAllowed, parseJsonBody, sendJson } from '../lib/http.js';
import { validatePlayerBooking } from '../lib/validation.js';
import { createPlayerBooking } from '../lib/store.js';
import { sendOrganizerAlert } from '../lib/email.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const ip = getClientIp(req);
  const rl = checkRateLimit(`bookings:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return sendJson(
      res,
      429,
      { ok: false, error: 'Too many submissions from your connection. Please wait a few minutes and try again.' },
      { 'Retry-After': String(rl.retryAfterSec) }
    );
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch (err) {
    return sendJson(res, err.statusCode || 400, { ok: false, error: err.message });
  }

  const parsed = validatePlayerBooking(body);
  if (!parsed.ok) {
    // Silent 200-style rejection for spam bots or clean 400 for real users
    if (parsed.isSpam) {
      return sendJson(res, 400, { ok: false, error: parsed.error });
    }
    return sendJson(res, 400, { ok: false, error: parsed.error, errors: parsed.errors });
  }

  try {
    const { mode, booking, settings } = await createPlayerBooking(parsed.data);

    // Non-blocking optional Resend organizer email alert
    sendOrganizerAlert({
      subject: `[Karachi Open] New Player Entry ${booking.booking_code} — ${booking.full_name}`,
      text: [
        `Booking Code: ${booking.booking_code}`,
        `Status: ${booking.booking_status} (Payment: ${booking.payment_status})`,
        `Player: ${booking.full_name}`,
        `WhatsApp: ${booking.whatsapp_phone}`,
        `Area: ${booking.karachi_area} | Age: ${booking.age_group}`,
        `Format: ${booking.play_format} | Level: ${booking.skill_level}`,
        booking.partner_name ? `Partner: ${booking.partner_name} (${booking.partner_phone || 'N/A'})` : null,
        booking.payment_reference ? `Payment Ref: ${booking.payment_method} / ${booking.payment_reference}` : null
      ]
        .filter(Boolean)
        .join('\n')
    }).catch(() => {});

    return sendJson(res, 201, {
      ok: true,
      mode,
      booking: {
        id: booking.id,
        booking_code: booking.booking_code,
        full_name: booking.full_name,
        karachi_area: booking.karachi_area,
        play_format: booking.play_format,
        booking_status: booking.booking_status,
        payment_status: booking.payment_status,
        created_at: booking.created_at
      },
      organizer_phone: settings.organizer_phone,
      entry_fee_pkr: settings.entry_fee_pkr,
      payment_instructions: settings.payment_instructions
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      code: err.code || 'BOOKING_ERROR',
      existing_code: err.existingCode || null,
      error: err.message || 'Unable to submit registration right now.'
    });
  }
}
