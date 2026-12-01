# Digital Oasis Front Office website

Marketing site for two AI employees for home-service businesses:
- **Ava, AI Receptionist** (inbound calls)
- **Alex, AI Dispatcher** (calls web leads back and books jobs)

Plain HTML, CSS and JavaScript with a three.js 3D hero (loaded from a CDN). No build step and no database.

## Deploy on Vercel
1. Import this repository in Vercel. Framework preset: **Other**. No build command, no output directory.
2. In Project → Settings → Environment Variables, add `LEAD_WEBHOOK_URL` (and optionally `LEAD_WEBHOOK_SECRET`). See `.env.example`.
3. Deploy.

## Demo form
The form posts to `/api/demo` (`api/demo.js`), which validates the request and forwards it as JSON to `LEAD_WEBHOOK_URL`, for example an n8n webhook that creates the contact in GoHighLevel. If the variable is not set, the form still shows success and the lead is only written to the Vercel function log.

Payload sent to the webhook:
`name, business, phone, email, trade, interest, notes, consent, consent_text, source, submitted_at, page`

## Edit content
Everything is in `index.html`: copy, FAQ, the example call transcript (`script` array) and colors (CSS variables at the top of the `<style>` block).
