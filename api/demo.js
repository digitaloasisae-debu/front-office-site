// Vercel serverless function: receives the "Book a free demo" form and forwards it.
// Set LEAD_WEBHOOK_URL in Vercel → Project → Settings → Environment Variables
// (for example your n8n webhook that creates the lead in GoHighLevel).
// No database is needed: the lead is stored in your CRM.

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  // Honeypot: bots fill the hidden field. Pretend success, send nothing.
  if (body.company_site) return res.status(200).json({ ok: true });

  const clean = (v, max = 300) => String(v ?? '').trim().slice(0, max);
  const lead = {
    name: clean(body.name, 120),
    business: clean(body.business, 160),
    phone: clean(body.phone, 40),
    email: clean(body.email, 160),
    trade: clean(body.trade, 60),
    interest: clean(body.interest, 60),
    notes: clean(body.notes, 2000),
    consent: body.consent === true,
    consent_text: 'I agree that Digital Oasis may call and text me at this number, including with automated or AI calls, about this demo.',
    source: 'website-demo-form',
    submitted_at: new Date().toISOString(),
    page: clean(req.headers.referer, 300),
  };

  const digits = lead.phone.replace(/\D/g, '');
  if (!lead.name || !lead.business || digits.length < 10 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email) || !lead.consent) {
    return res.status(400).json({ ok: false, error: 'Missing or invalid fields' });
  }

  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) {
    console.warn('LEAD_WEBHOOK_URL is not set. Lead not forwarded:', lead.email);
    return res.status(200).json({ ok: true, forwarded: false });
  }

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.LEAD_WEBHOOK_SECRET ? { 'X-Webhook-Secret': process.env.LEAD_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(lead),
    });
    if (!r.ok) throw new Error('Webhook returned ' + r.status);
    return res.status(200).json({ ok: true, forwarded: true });
  } catch (err) {
    console.error('Lead forward failed:', err.message);
    return res.status(502).json({ ok: false, error: 'Could not save your request' });
  }
};
