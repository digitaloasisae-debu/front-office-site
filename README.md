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

## Client onboarding form
`/onboard` (`onboard.html`) is a 6-step form for new clients: business details for number verification, contacts, services and area, hours, technicians with Google Calendar emails, phone setup and branding. Drafts save in the visitor's browser. On submit it posts to `/api/onboard` (`api/onboard.js`), which validates it, adds a reference like `OB-261201-AB12`, and forwards the JSON to `ONBOARDING_WEBHOOK_URL` (falls back to `LEAD_WEBHOOK_URL`). The logo is included as a base64 data URL.

## Edit content
Everything is in `index.html`: copy, FAQ, the example call transcript (`script` array) and colors (CSS variables at the top of the `<style>` block).

## Customer booking link (`/book`)

`/book?id=…` (`book.html`) is the page a customer opens from a "pick your time" link the office sends after a handoff call. It shows open times for the trade(s) on the link (together, same day, or separate days for two trades) and books in one tap. It talks to `/api/booking` (`api/booking.js`), which forwards to `BOOKING_WEBHOOK_URL` (the n8n "booking page" webhook). Links are one-time and expire after 7 days.
