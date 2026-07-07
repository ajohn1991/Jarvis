# Jarvis — System Architecture

Real-time AI business assistant for **Shine Bright Window Cleaning** and **AJ.Automates**.

## Overview

Jarvis is a multi-tenant-ready SaaS-style web application that centralises leads, quotes, jobs, customers, subcontractors, and business intelligence behind a single dashboard and AI co-pilot.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           CLIENT (Browser / Mobile)                      │
│  Next.js App Router · React 19 · Tailwind CSS · Server Components       │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
            Server Actions    API Routes    Middleware (auth)
                    │               │               │
                    └───────────────┼───────────────┘
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         APPLICATION LAYER (src/lib)                      │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐   │
│  │ Quote Engine │ │ AI Assistant │ │  Validators  │ │  RBAC Guards │   │
│  └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
          ┌─────────────────────────┼─────────────────────────┐
          ▼                         ▼                         ▼
   ┌─────────────┐          ┌─────────────┐          ┌─────────────┐
   │  Supabase   │          │  OpenAI API │          │  Phase 2+   │
   │ PostgreSQL  │          │  (GPT-4o)   │          │ Integrations│
   │ Auth + RLS  │          └─────────────┘          │ Gmail, GCal │
   └─────────────┘                                   │ Twilio, etc │
                                                     └─────────────┘
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | Next.js 16, React 19, Tailwind CSS 4 | Dashboard UI, SSR, mobile-first |
| Backend | Next.js API Routes + Server Actions | Business logic, AI orchestration |
| Database | Supabase (PostgreSQL) | Persistent storage, RLS, realtime (future) |
| Auth | Supabase Auth | Email/password, JWT sessions, RBAC |
| AI | OpenAI API | Chat assistant with live business context |
| Hosting | Vercel | Edge deployment, preview environments |

## Directory Structure

```
/workspace
├── docs/
│   ├── ARCHITECTURE.md          # This file
│   └── DATABASE.md              # Schema reference & ERD notes
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql
├── src/
│   ├── app/
│   │   ├── (auth)/login/        # Authentication pages
│   │   ├── (dashboard)/         # Protected app shell
│   │   │   ├── page.tsx         # Dashboard home
│   │   │   ├── leads/           # Lead management
│   │   │   ├── customers/       # Customer CRM
│   │   │   ├── quotes/          # Quote generator & history
│   │   │   ├── jobs/            # Scheduling & bookings
│   │   │   └── chat/            # AI assistant
│   │   ├── api/                 # REST endpoints
│   │   │   ├── chat/            # OpenAI streaming chat
│   │   │   ├── dashboard/       # Aggregated stats
│   │   │   ├── leads/
│   │   │   ├── customers/
│   │   │   ├── quotes/
│   │   │   └── jobs/
│   │   └── auth/callback/       # Supabase OAuth callback
│   ├── components/
│   │   ├── ui/                  # Reusable primitives (Button, Card, …)
│   │   ├── layout/              # Sidebar, header, page shell
│   │   ├── dashboard/           # Dashboard widgets
│   │   ├── leads/               # Lead forms & tables
│   │   ├── quotes/              # Quote builder
│   │   └── chat/                # Chat interface
│   ├── lib/
│   │   ├── supabase/            # Browser, server, middleware clients
│   │   ├── ai/                  # Context builder + OpenAI client
│   │   ├── quotes/              # Pricing rules engine
│   │   ├── validations/         # Zod schemas
│   │   └── utils.ts             # cn(), formatters
│   └── types/
│       └── database.ts          # TypeScript types mirroring DB
├── middleware.ts                # Auth session refresh + route guard
├── .env.example                 # Required environment variables
└── README.md                    # Setup & testing guide
```

## Core Domain Modules (Phase 1)

### 1. Dashboard
Aggregates KPIs from `leads`, `quotes`, `jobs`, and `customers` tables via a single stats API. Widgets: new leads, today's schedule, overdue follow-ups, revenue, conversion rate.

### 2. Lead Management
CRUD for leads with classification (service, urgency, source, score). Manual entry form. Status workflow: `new → contacted → quoted → won/lost`.

### 3. Quote Generator
Rule-based pricing engine (`src/lib/quotes/calculator.ts`) using property type, service, frequency, access difficulty, and postcode area. Quotes stored with line items; draft → pending approval → sent.

### 4. Job Booking
Jobs linked to accepted quotes or customers directly. Scheduling with date/time, assigned subcontractor, status tracking. Conflict detection on overlapping slots.

### 5. AI Chat Assistant
`/api/chat` loads a **business context snapshot** (recent leads, jobs today, revenue, overdue items) and sends it to OpenAI as system context. User questions are answered using real DB data.

## Security Model

- **Supabase Row Level Security (RLS)** on all tables
- **Roles**: `admin`, `staff`, `subcontractor` stored on `profiles`
- Admins: full access
- Staff: read/write business data, no user management
- Subcontractors: read assigned jobs only (Phase 2 portal)
- API routes verify session via `createServerClient`
- Service role key used only server-side, never exposed to browser

## Integration Points (Phase 2+)

| Integration | Trigger | Module |
|-------------|---------|--------|
| Gmail | Inbound email → lead | `integrations/gmail` |
| Google Calendar | Job booked → event | `integrations/calendar` |
| Twilio/WhatsApp | Outbound messages | `integrations/messaging` |
| Stripe | Quote accepted → invoice | `integrations/payments` |
| Webhooks | External form submissions | `api/webhooks/leads` |

Each integration will implement a common `IntegrationAdapter` interface for easy extension.

## Data Flow Examples

### New Lead → Quote → Job

```
Manual entry / API
       │
       ▼
   leads (status: new)
       │
       ▼ classify + score (AI or rules)
   leads (status: contacted)
       │
       ▼ quote calculator
   quotes (status: draft)
       │
       ▼ admin approval
   quotes (status: sent)
       │
       ▼ customer accepts
   quotes (status: accepted) ──► customers (upsert)
       │
       ▼ schedule job
   jobs (status: scheduled)
```

### AI Chat Query

```
User: "What jobs are booked today?"
       │
       ▼
/api/chat loads context from DB
       │
       ▼
OpenAI with system prompt + business snapshot
       │
       ▼
Streaming response to UI
```

## Deployment

1. Push to GitHub → Vercel auto-deploy
2. Set environment variables in Vercel dashboard
3. Run Supabase migration against production project
4. Configure Supabase Auth redirect URLs for production domain

## Assumptions

- Single organisation (Shine Bright) for MVP; multi-tenant `organisation_id` column included for future SaaS expansion
- GBP (£) currency throughout
- UK postcodes for area-based routing and pricing
- Quote approval is manual in Phase 1 (no auto-send)
- Subcontractor portal deferred to Phase 2; schema ready now
