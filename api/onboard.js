// Vercel serverless function: receives the client onboarding form (onboard.html) and forwards it.
// Set ONBOARDING_WEBHOOK_URL in Vercel → Project → Settings → Environment Variables
// (for example an n8n webhook that creates the client in GHL and adds a row to the Clients sheet).

const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const required = ['legal_name', 'biz_type', 'ein', 'website', 'street', 'city', 'state', 'zip',
    'owner_name', 'owner_title', 'owner_email', 'owner_phone', 'office_email', 'office_phone',
    'services', 'zips', 'main_number'];
  const missing = required.filter(k => !String(body[k] ?? '').trim());
  const techs = Array.isArray(body.technicians) ? body.technicians : [];
  if (!techs.length || techs.some(t => !t.name || !t.calendar)) missing.push('technicians');
  if (!body.agree_authorized || !body.agree_calls || !body.agree_forms) missing.push('agreements');
  if (missing.length) return res.status(400).json({ ok: false, error: 'Missing: ' + missing.join(', ') });

  // Logo arrives as a data URL; keep it only if it is a small image.
  let logo = typeof body.logo === 'string' ? body.logo : '';
  if (!/^data:image\/(png|jpe?g|svg\+xml);base64,/.test(logo) || logo.length > 1.5 * 1024 * 1024) logo = '';

  const ref = 'OB-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
  const payload = {
    ref,
    submitted_at: new Date().toISOString(),
    source: 'website-onboarding-form',
    ...body,
    logo,
    ein: String(body.ein).replace(/[^\d]/g, '').replace(/^(\d{2})(\d{7})$/, '$1-$2'),
    zip_list: String(body.zips || '').split(/[\s,;]+/).filter(z => /^\d{5}$/.test(z)),
  };

  const url = process.env.ONBOARDING_WEBHOOK_URL || process.env.LEAD_WEBHOOK_URL;
  if (!url) {
    console.warn('ONBOARDING_WEBHOOK_URL is not set. Onboarding not forwarded:', ref, payload.legal_name);
    return res.status(200).json({ ok: true, ref, forwarded: false });
  }

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.LEAD_WEBHOOK_SECRET ? { 'X-Webhook-Secret': process.env.LEAD_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(payload),
    });
    if (!r.ok) throw new Error('Webhook returned ' + r.status);
    return res.status(200).json({ ok: true, ref, forwarded: true });
  } catch (err) {
    console.error('Onboarding forward failed:', ref, err.message);
    return res.status(502).json({ ok: false, error: 'Could not save your answers' });
  }
};
