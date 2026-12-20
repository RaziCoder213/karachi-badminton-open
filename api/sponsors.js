import { checkRateLimit, getClientIp, methodNotAllowed, parseJsonBody, sendJson } from '../lib/http.js';
import { validateSponsorEnquiry } from '../lib/validation.js';
import { createSponsorEnquiry } from '../lib/store.js';
import { sendOrganizerAlert } from '../lib/email.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const ip = getClientIp(req);
  const rl = checkRateLimit(`sponsors:${ip}`, 8, 10 * 60 * 1000);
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

  const parsed = validateSponsorEnquiry(body);
  if (!parsed.ok) {
    return sendJson(res, 400, { ok: false, error: parsed.error, errors: parsed.errors });
  }

  try {
    const { mode, sponsor, settings } = await createSponsorEnquiry(parsed.data);

    sendOrganizerAlert({
      subject: `[Karachi Open] New Sponsor Enquiry ${sponsor.reference_code} — ${sponsor.business_name}`,
      text: [
        `Reference Code: ${sponsor.reference_code}`,
        `Business: ${sponsor.business_name} (${sponsor.business_category})`,
        `Contact: ${sponsor.contact_name}`,
        `WhatsApp: ${sponsor.whatsapp_phone}`,
        `Tier: ${sponsor.tier_selected}`,
        sponsor.contribution_notes ? `Notes: ${sponsor.contribution_notes}` : null
      ]
        .filter(Boolean)
        .join('\n')
    }).catch(() => {});

    return sendJson(res, 201, {
      ok: true,
      mode,
      sponsor: {
        id: sponsor.id,
        reference_code: sponsor.reference_code,
        business_name: sponsor.business_name,
        tier_selected: sponsor.tier_selected,
        status: sponsor.status,
        created_at: sponsor.created_at
      },
      organizer_phone: settings.organizer_phone
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || 'Unable to submit sponsorship enquiry right now.'
    });
  }
}
