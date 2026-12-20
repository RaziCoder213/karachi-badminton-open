// Optional organizer email alerts via Resend HTTPS API (zero extra packages).
// Non-blocking: if RESEND_API_KEY is not configured, safely no-ops.

export async function sendOrganizerAlert({ subject, text }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const to = (process.env.ORGANIZER_ALERT_EMAIL || '').trim();
  const from = (process.env.NOTIFICATION_FROM_EMAIL || 'Karachi Open <onboarding@resend.dev>').trim();

  if (!apiKey || !to) {
    return { sent: false, skipped: true };
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [to], subject, text })
    });
    if (!resp.ok) {
      return { sent: false, status: resp.status };
    }
    return { sent: true };
  } catch {
    return { sent: false, error: 'network_error' };
  }
}
