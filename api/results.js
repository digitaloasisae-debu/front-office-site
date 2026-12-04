// Vercel serverless function behind /results (a client's private results page).
// Forwards to the n8n "results" webhook. Uses RESULTS_WEBHOOK_URL if set,
// otherwise BOOKING_WEBHOOK_URL with /booking-page swapped for /results.
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const clean = (v, max = 80) => String(v ?? '').trim().slice(0, max);
  const client = clean(body.client, 40), key = clean(body.key, 80);
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(client) || !/^[A-Za-z0-9_-]{8,80}$/.test(key)) return res.status(400).json({ ok: false, error: 'This results link is not valid.' });
  const days = [7, 30, 90].includes(Number(body.days)) ? Number(body.days) : 7;

  const url = process.env.RESULTS_WEBHOOK_URL
    || (process.env.BOOKING_WEBHOOK_URL || '').replace(/\/booking-page\/?$/, '/results');
  if (!url || !/\/results$/.test(url)) return res.status(503).json({ ok: false, error: 'Results are not switched on yet.' });
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(process.env.LEAD_WEBHOOK_SECRET ? { 'X-Webhook-Secret': process.env.LEAD_WEBHOOK_SECRET } : {}) },
      body: JSON.stringify({ client, key, days }),
    });
    const data = await r.json().catch(() => ({}));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(r.ok ? 200 : r.status).json(data);
  } catch (err) {
    console.error('Results forward failed:', err.message);
    return res.status(502).json({ ok: false, error: 'We could not reach the results system. Please try again in a minute.' });
  }
};
