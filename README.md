# Karachi Badminton Open — Booking System, Mobile Admin Panel & Supabase Backend

Full-stack tournament website and mobile-first organizer admin console built for **Karachi Badminton Open**.

## Architecture

- **`/` (`index.html`, `styles.css`, `script.js`)** — Public Edition 01 Demand Check & Tournament landing page with Live Demand Pulse (progress toward 32-player / 16-doubles-team launch threshold, Singles/Doubles split, anonymized top Karachi neighborhoods requesting courts), transparent 3-step launch roadmap, skill-grouped flights, zero-risk sponsor ROI tiers, Karachi area autocomplete, Pakistani WhatsApp normalization, instant reference receipts (`KBO-P-XXXX` / `KBO-S-XXXX`) with 1-tap WhatsApp group-share invites, and mobile UX polish (`>= 16px` inputs, `>= 44px` tap targets).
- **`/admin` (`admin/index.html`, `admin/admin.css`, `admin/admin.js`)** — Mobile-first organizer console featuring a live **Edition 01 Demand Validation Go/No-Go Scorecard**, **Karachi Neighborhood Demand** venue-picker chart, Skill & Age demographics, 1-tap Player & Sponsor WhatsApp outreach pitch copy buttons, Players roster (search/filters/1-tap WhatsApp & Call/Check-In), Sponsors CRM, Live Event Settings (`interest` / `booking_open` / `waitlist_only` / `closed`), and CSV exports.
- **`/api/*` + `lib/*`** — Vercel Node.js serverless backend (`10` functions, Hobby-plan safe) supporting both:
  - **Preview Mode (out of the box):** Runs immediately before Supabase credentials are connected so you can test every booking, admin action, CSV export, and live setting end-to-end.
  - **Live Supabase Mode (automatic on env var setup):** Switches automatically to Supabase Postgres + strict Row Level Security + atomic capacity RPCs + Supabase Auth verification the moment `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`) are added.
- **`supabase/migrations/001_initial_schema.sql`** — Complete Postgres schema (`event_settings`, `player_bookings`, `sponsor_enquiries`, `admin_activity_log`), indexes, strict default-deny RLS policies, and atomic booking RPCs (`create_player_booking`, `create_sponsor_enquiry`).

## Local Development & Verification

```bash
npm install
npm run check
npm test
npm run dev
```

Open `http://127.0.0.1:4173` for the public site and `http://127.0.0.1:4173/admin` for the admin panel.

## Switching to Live Supabase (2-Minute Setup)

1. Open your Supabase project → **SQL Editor** and run `supabase/migrations/001_initial_schema.sql`.
2. In Supabase **Authentication → Users**, create your organizer account (email + password).
3. In Vercel **Project Settings → Environment Variables**, add the variables listed in `.env.example`:
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY` *(or legacy `SUPABASE_ANON_KEY`)*
   - `SUPABASE_SECRET_KEY` *(or legacy `SUPABASE_SERVICE_ROLE_KEY`)*
   - `SUPABASE_JWKS_URL` *(optional — auto-derived from `SUPABASE_URL`)*
   - `ADMIN_EMAILS` (e.g. `codingwithrazi@gmail.com`)
   - *(Optional)* `RESEND_API_KEY`, `NOTIFICATION_FROM_EMAIL`, `ORGANIZER_ALERT_EMAIL`
4. Redeploy on Vercel. `/api/health` will report `"mode": "supabase"` and `/admin` will require Supabase Auth sign-in automatically.
