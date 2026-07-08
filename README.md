# Jarvis — AI Business Assistant for Shine Bright Window Cleaning

Real-time AI co-pilot for managing leads, quotes, jobs, customers, and business intelligence.

## Phase 1 MVP

- **Dashboard** — KPIs, today's schedule, overdue follow-ups, revenue, conversion rate
- **Lead management** — Manual entry, scoring, next-action recommendations
- **Customer database** — CRM with lifetime value tracking
- **Quote generator** — Rule-based pricing with manual approval workflow
- **Job booking** — Scheduling with subcontractor conflict detection
- **AI chat** — OpenAI assistant connected to live business data

## Phase 2 (Current)

- **Gmail integration** — OAuth connect, inbox polling, auto-create leads from emails
- **Google Calendar** — Auto-sync jobs to calendar on booking
- **Automation engine** — Follow-up sequences (new lead reply, quote follow-up, review request, reactivation)
- **Subcontractor portal** — `/portal/jobs` — view assigned jobs, update status, track payouts
- **Integrations UI** — `/dashboard/settings` — connect Google, poll inbox, sync calendar
- **Automations UI** — `/dashboard/automations` — view rules, scheduled items, logs
- **Vercel Cron** — Processes due automations every 2 hours

## Phase 3 (Current)

- **Twilio SMS/WhatsApp** — inbound messages create leads; automations send via SMS
- **Stripe payments** — pay quotes via Checkout; subscription billing for residential plans
- **Review automation** — Google review links in email + SMS after job completion
- **Advanced analytics** — revenue trends, profit breakdown, lead sources, service performance
- **Daily AI briefing** — auto-generated at 7am with priority actions and target tracking
- **Subcontractor photos** — before/after photo upload from portal (Supabase Storage)

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_phase2_integrations.sql`
   - `supabase/migrations/003_phase3_payments_messaging.sql`
   - `supabase/seed.sql` (optional demo data)
3. Copy your project URL and keys from **Settings → API**

### 3. Configure environment

```bash
cp .env.example .env.local
```

Fill in:

| Variable | Where to get it |
|----------|-----------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API (keep secret!) |
| `OPENAI_API_KEY` | [platform.openai.com](https://platform.openai.com/api-keys) |
| `GOOGLE_CLIENT_ID` | Google Cloud Console (Phase 2) |
| `GOOGLE_CLIENT_SECRET` | Google Cloud Console (Phase 2) |
| `CRON_SECRET` | Random string for Vercel cron auth |
| `TWILIO_ACCOUNT_SID` | Twilio Console (Phase 3) |
| `TWILIO_AUTH_TOKEN` | Twilio Console (Phase 3) |
| `TWILIO_PHONE_NUMBER` | Twilio phone number e.g. `+447700900000` |
| `STRIPE_SECRET_KEY` | Stripe Dashboard (Phase 3) |
| `STRIPE_WEBHOOK_SECRET` | Stripe Webhook endpoint secret |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` for local dev |

### Google OAuth setup (Phase 2)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project → Enable **Gmail API** and **Google Calendar API**
3. Create OAuth 2.0 credentials (Web application)
4. Add redirect URI: `http://localhost:3000/api/integrations/google/callback`
5. Copy Client ID and Secret to `.env.local`

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Create your account

1. Go to `/login` and sign up with email/password
2. First user is auto-assigned to the Shine Bright organisation as admin
3. If you skipped seed data, the org is created by the migration trigger on signup

## Testing Each Feature

### Dashboard
- Visit `/dashboard` after running seed data
- Verify KPI cards show leads, jobs, revenue, conversion rate
- Check today's schedule and overdue follow-ups widgets

### Leads
- Go to **Leads → New Lead**
- Fill in a test lead (try urgency "urgent" to see high score)
- Confirm lead appears in list with auto-generated score and next action

### Quotes
- Go to **Quotes → New Quote**
- Select service, property type, frequency
- Click **Preview Price** to see rule-based calculation
- Save as draft — appears in quotes list with status "draft"

### Jobs
- Go to **Jobs → Book Job**
- Select a customer, set date/time, assign subcontractor
- Try booking same subcontractor at overlapping time — should get conflict error

### AI Chat
- Go to **AI Assistant**
- Ask: "What jobs are booked today?" or "What should I focus on today?"
- Jarvis responds using live database context

### Gmail (Phase 2)
- Go to **Integrations** (`/dashboard/settings`)
- Connect Google → Poll Inbox
- Unread emails become leads with auto-classification

### Calendar (Phase 2)
- Book a job → auto-syncs to Google Calendar
- Or use Settings → Sync Jobs for batch sync

### Automations (Phase 2)
- Create a lead → check **Automations** for scheduled auto-reply
- Send a quote → 2-day follow-up auto-scheduled
- Manually run: `curl -X POST http://localhost:3000/api/cron/follow-ups`

### Subcontractor Portal (Phase 2)
- Link `subcontractors.profile_id` to auth user (see below)
- Set `profiles.role = 'subcontractor'`
- Sign in → redirected to `/portal/jobs`

### Analytics (Phase 3)
- Visit `/dashboard/analytics` for revenue trends, profit, lead sources
- Check service performance and subcontractor metrics

### Daily Briefing (Phase 3)
- Visit `/dashboard/briefing` → Generate Today's Briefing
- Auto-runs daily at 7am via Vercel Cron

### Stripe Payments (Phase 3)
- Quotes list → **Pay** button opens Stripe Checkout
- Webhook: `POST /api/webhooks/stripe` (configure in Stripe Dashboard)

### Twilio SMS (Phase 3)
- Configure webhook: `POST /api/webhooks/twilio`
- Inbound SMS/WhatsApp auto-creates leads

## Project Structure

```
docs/ARCHITECTURE.md     — System design & data flows
docs/DATABASE.md         — Schema reference
supabase/migrations/     — PostgreSQL schema
supabase/seed.sql        — Demo data
src/app/dashboard/       — Protected UI pages
src/app/api/             — REST endpoints
src/components/          — UI components
src/lib/ai/              — AI context + OpenAI
src/lib/quotes/          — Pricing engine
src/types/               — TypeScript types
```

## Deploy to Vercel

1. Push to GitHub
2. Import in Vercel
3. Add all environment variables from `.env.example`
4. In Supabase Auth settings, add your Vercel URL to redirect URLs:
   - `https://your-app.vercel.app/auth/callback`

## Phase 3 Setup Notes

### Supabase Storage for job photos

1. Supabase Dashboard → Storage → Create bucket `job-photos` (public)
2. Add policy: authenticated users can upload, public can read

### Stripe webhook

1. Stripe Dashboard → Webhooks → Add endpoint: `https://your-app.vercel.app/api/webhooks/stripe`
2. Event: `checkout.session.completed`
3. Copy signing secret to `STRIPE_WEBHOOK_SECRET`

### Twilio webhook

1. Twilio Console → Phone Number → Messaging webhook: `https://your-app.vercel.app/api/webhooks/twilio`

## Completed — All Phases

Phases 1–3 are implemented. Future enhancements could include:
- WhatsApp Business API (beyond Twilio sandbox)
- Xero/QuickBooks accounting sync
- Mobile native app
- Multi-tenant SaaS onboarding for other cleaning businesses

## Security Notes

- Never commit `.env.local` or API keys to git
- `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS — server-side only
- Rotate any API key that has been exposed in chat or logs
