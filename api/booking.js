// Vercel serverless function behind /book (the customer's "pick your time" page).
// Forwards to the n8n "booking page" webhook. Set BOOKING_WEBHOOK_URL in Vercel → Settings → Environment Variables,
// e.g. https://YOUR-N8N/webhook/booking-page
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }

  const clean = (v, max = 120) => String(v ?? '').trim().slice(0, max);
  const action = body.action === 'book' ? 'book' : 'slots';
  const id = clean(body.id, 64);
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(id)) return res.status(400).json({ ok: false, error: 'This booking link is not valid.' });

  const payload = {
    action, id,
    preferred_day: clean(body.preferred_day, 20),
    preference: clean(body.preference, 20),
    slot_id: action === 'book' ? clean(body.slot_id, 400) : '',
  };
  const url = process.env.BOOKING_WEBHOOK_URL;
  if (!url) return res.status(503).json({ ok: false, error: 'Online booking is not switched on yet. Please call the office.' });

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.LEAD_WEBHOOK_SECRET ? { 'X-Webhook-Secret': process.env.LEAD_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => ({}));
    return res.status(r.ok ? 200 : r.status).json(data);
  } catch (err) {
    console.error('Booking forward failed:', err.message);
    return res.status(502).json({ ok: false, error: 'We could not reach the booking system. Please try again in a minute.' });
  }
};
