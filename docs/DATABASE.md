# Jarvis — Database Schema

PostgreSQL schema managed via Supabase. Migration file: `supabase/migrations/001_initial_schema.sql`.

## Entity Relationship (Phase 1)

```
organisations ──┬── profiles (users)
                ├── customers ──┬── leads
                │               ├── quotes ── quote_line_items
                │               └── jobs
                └── subcontractors ── jobs (assigned)

automation_logs (Phase 2 prep)
messages (Phase 2 prep)
```

## Tables

### organisations
Multi-tenant root. MVP uses a single default org.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| name | text | e.g. "Shine Bright Window Cleaning" |
| slug | text UNIQUE | URL-safe identifier |
| settings | jsonb | Pricing defaults, branding |
| created_at | timestamptz | |

### profiles
Extends `auth.users`. Created via trigger on signup.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK FK auth.users | |
| organisation_id | uuid FK | |
| role | user_role | admin, staff, subcontractor |
| full_name | text | |
| email | text | |
| phone | text | |

### customers
Converted leads and repeat clients.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| organisation_id | uuid FK | |
| full_name, email, phone | text | |
| address_line1, city, postcode | text | |
| property_type | property_type | |
| customer_type | text | residential, commercial |
| notes | text | |
| tags | text[] | |
| lifetime_value | numeric | Running total |
| last_service_at | timestamptz | |

### leads
Inbound opportunities before conversion.

| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| source | lead_source | website, manual, etc. |
| status | lead_status | new, contacted, quoted, won, lost |
| service_type | service_type | |
| urgency | urgency | |
| score | int 0-100 | Conversion likelihood |
| estimated_value | numeric | |
| next_action | text | AI/rule recommendation |
| follow_up_at | timestamptz | |
| postcode, city | text | Area routing |

### quotes
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| quote_number | text UNIQUE | SB-2026-0001 |
| status | quote_status | draft → sent → accepted |
| subtotal, vat_amount, total | numeric | |
| valid_until | date | |
| pricing_breakdown | jsonb | Calculator audit trail |

### quote_line_items
Individual services on a quote.

### jobs
Scheduled work.

| Column | Type | Notes |
|--------|------|-------|
| scheduled_start, scheduled_end | timestamptz | |
| status | job_status | |
| subcontractor_id | uuid FK nullable | |
| revenue, subcontractor_payout | numeric | |

### subcontractors
Field teams with performance metrics.

## Enums

- `user_role`: admin, staff, subcontractor
- `lead_source`: website, email, phone, whatsapp, facebook, google_ads, manual, referral
- `lead_status`: new, contacted, quoted, won, lost, nurture
- `service_type`: window_cleaning, gutter_cleaning, pressure_washing, roof_cleaning, commercial, residential_subscription
- `quote_status`: draft, pending_approval, sent, accepted, rejected, expired
- `job_status`: scheduled, confirmed, in_progress, completed, cancelled, no_show
- `urgency`: low, medium, high, urgent
- `property_type`: house, flat, bungalow, commercial, industrial, other

## RLS Policies (Summary)

| Table | admin/staff | subcontractor |
|-------|-------------|---------------|
| All org tables | Full CRUD within org | Jobs assigned to them: SELECT + UPDATE status |
| profiles | Read org members | Own profile only |

## Indexes

- `leads(organisation_id, status, follow_up_at)` — dashboard overdue queries
- `jobs(organisation_id, scheduled_start, status)` — today's schedule
- `quotes(organisation_id, status, created_at)` — conversion metrics
- `customers(postcode)` — area grouping

## Seed Data

Run `supabase/seed.sql` after migration for demo organisation, sample leads, and pricing settings.
