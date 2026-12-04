// Vercel serverless function behind /manage (the customer's "cancel or reschedule" page).
// Forwards to the n8n "manage-booking" webhook. Uses MANAGE_WEBHOOK_URL if set,
// otherwise BOOKING_WEBHOOK_URL with /booking-page swapped for /manage-booking.
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }

  const clean = (v, max = 120) => String(v ?? '').trim().slice(0, max);
  const action = ['view', 'cancel', 'reschedule'].includes(body.action) ? body.action : 'view';
  const id = clean(body.id, 64);
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(id)) return res.status(400).json({ ok: false, error: 'This link is not valid.' });

  const url = process.env.MANAGE_WEBHOOK_URL
    || (process.env.BOOKING_WEBHOOK_URL || '').replace(/\/booking-page\/?$/, '/manage-booking');
  if (!url || !/manage-booking/.test(url)) return res.status(503).json({ ok: false, error: 'Online changes are not switched on yet. Please call the office.' });

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.LEAD_WEBHOOK_SECRET ? { 'X-Webhook-Secret': process.env.LEAD_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify({ action, id, reason: action === 'cancel' ? clean(body.reason, 300) : '' }),
    });
    const data = await r.json().catch(() => ({}));
    return res.status(r.ok ? 200 : r.status).json(data);
  } catch (err) {
    console.error('Manage forward failed:', err.message);
    return res.status(502).json({ ok: false, error: 'We could not reach the booking system. Please try again in a minute.' });
  }
};
