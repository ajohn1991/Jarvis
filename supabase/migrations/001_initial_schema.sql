-- Jarvis Phase 1: Initial schema for Shine Bright Window Cleaning
-- Run via Supabase SQL Editor or: supabase db push

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE user_role AS ENUM ('admin', 'staff', 'subcontractor');
CREATE TYPE lead_source AS ENUM (
  'website', 'email', 'phone', 'whatsapp', 'facebook', 'google_ads', 'manual', 'referral'
);
CREATE TYPE lead_status AS ENUM ('new', 'contacted', 'quoted', 'won', 'lost', 'nurture');
CREATE TYPE service_type AS ENUM (
  'window_cleaning', 'gutter_cleaning', 'pressure_washing',
  'roof_cleaning', 'commercial', 'residential_subscription'
);
CREATE TYPE quote_status AS ENUM (
  'draft', 'pending_approval', 'sent', 'accepted', 'rejected', 'expired'
);
CREATE TYPE job_status AS ENUM (
  'scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'
);
CREATE TYPE urgency AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE property_type AS ENUM (
  'house', 'flat', 'bungalow', 'commercial', 'industrial', 'other'
);

-- Organisations (multi-tenant ready; MVP uses one org)
CREATE TABLE organisations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  settings JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'staff',
  full_name TEXT,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Subcontractors
CREATE TABLE subcontractors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  payout_percentage NUMERIC(5,2) NOT NULL DEFAULT 60.00,
  service_areas TEXT[] DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  rating NUMERIC(3,2) DEFAULT 5.00,
  jobs_completed INT NOT NULL DEFAULT 0,
  jobs_missed INT NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Customers
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address_line1 TEXT,
  address_line2 TEXT,
  city TEXT,
  postcode TEXT,
  property_type property_type DEFAULT 'house',
  customer_type TEXT NOT NULL DEFAULT 'residential',
  notes TEXT,
  tags TEXT[] DEFAULT '{}',
  lifetime_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  last_service_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Leads
CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  source lead_source NOT NULL DEFAULT 'manual',
  status lead_status NOT NULL DEFAULT 'new',
  service_type service_type NOT NULL,
  urgency urgency NOT NULL DEFAULT 'medium',
  score INT NOT NULL DEFAULT 50 CHECK (score >= 0 AND score <= 100),
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address_line1 TEXT,
  city TEXT,
  postcode TEXT,
  property_type property_type DEFAULT 'house',
  message TEXT,
  estimated_value NUMERIC(12,2),
  next_action TEXT,
  follow_up_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quotes
CREATE TABLE quotes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  quote_number TEXT NOT NULL,
  status quote_status NOT NULL DEFAULT 'draft',
  service_type service_type NOT NULL,
  frequency TEXT DEFAULT 'one_off',
  property_type property_type DEFAULT 'house',
  access_difficulty TEXT DEFAULT 'standard',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  vat_rate NUMERIC(5,2) NOT NULL DEFAULT 20.00,
  vat_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  internal_notes TEXT,
  valid_until DATE,
  sent_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  pricing_breakdown JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, quote_number)
);

-- Quote line items
CREATE TABLE quote_line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quote_id UUID NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Jobs
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES quotes(id) ON DELETE SET NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  subcontractor_id UUID REFERENCES subcontractors(id) ON DELETE SET NULL,
  job_number TEXT NOT NULL,
  status job_status NOT NULL DEFAULT 'scheduled',
  service_type service_type NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  address_line1 TEXT,
  city TEXT,
  postcode TEXT,
  scheduled_start TIMESTAMPTZ NOT NULL,
  scheduled_end TIMESTAMPTZ NOT NULL,
  actual_start TIMESTAMPTZ,
  actual_end TIMESTAMPTZ,
  revenue NUMERIC(12,2) NOT NULL DEFAULT 0,
  subcontractor_payout NUMERIC(12,2) NOT NULL DEFAULT 0,
  customer_notes TEXT,
  internal_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, job_number)
);

-- Messages (Phase 2 prep)
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  channel TEXT NOT NULL DEFAULT 'email',
  direction TEXT NOT NULL DEFAULT 'outbound',
  subject TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  sent_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automation logs (Phase 2 prep)
CREATE TABLE automation_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  automation_key TEXT NOT NULL,
  trigger_entity TEXT,
  trigger_id UUID,
  status TEXT NOT NULL DEFAULT 'success',
  payload JSONB NOT NULL DEFAULT '{}',
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_leads_org_status ON leads(organisation_id, status);
CREATE INDEX idx_leads_follow_up ON leads(organisation_id, follow_up_at) WHERE follow_up_at IS NOT NULL;
CREATE INDEX idx_jobs_schedule ON jobs(organisation_id, scheduled_start, status);
CREATE INDEX idx_quotes_org_status ON quotes(organisation_id, status, created_at);
CREATE INDEX idx_customers_postcode ON customers(organisation_id, postcode);
CREATE INDEX idx_profiles_org ON profiles(organisation_id);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organisations_updated_at BEFORE UPDATE ON organisations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER leads_updated_at BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER quotes_updated_at BEFORE UPDATE ON quotes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subcontractors_updated_at BEFORE UPDATE ON subcontractors
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-create profile on signup (requires organisation to exist)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_org_id UUID;
BEGIN
  SELECT id INTO default_org_id FROM organisations WHERE slug = 'shine-bright' LIMIT 1;

  INSERT INTO profiles (id, organisation_id, role, full_name, email)
  VALUES (
    NEW.id,
    default_org_id,
    'admin',
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Helper: get user's organisation
CREATE OR REPLACE FUNCTION get_user_organisation_id()
RETURNS UUID AS $$
  SELECT organisation_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- RLS
ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcontractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_logs ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "Users can view org profiles" ON profiles
  FOR SELECT USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- Organisation policies
CREATE POLICY "Users can view own organisation" ON organisations
  FOR SELECT USING (id = get_user_organisation_id());

-- Generic org-scoped policies for business tables
CREATE POLICY "Org members full access customers" ON customers
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members full access leads" ON leads
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members full access quotes" ON quotes
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members full access quote items" ON quote_line_items
  FOR ALL USING (
    quote_id IN (SELECT id FROM quotes WHERE organisation_id = get_user_organisation_id())
  );
CREATE POLICY "Org members full access jobs" ON jobs
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members full access subcontractors" ON subcontractors
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members full access messages" ON messages
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members full access automation logs" ON automation_logs
  FOR ALL USING (organisation_id = get_user_organisation_id());

-- Subcontractors can view/update assigned jobs
CREATE POLICY "Subcontractors view assigned jobs" ON jobs
  FOR SELECT USING (
    subcontractor_id IN (
      SELECT s.id FROM subcontractors s
      JOIN profiles p ON p.organisation_id = s.organisation_id
      WHERE p.id = auth.uid() AND p.role = 'subcontractor'
    )
  );

-- Sequence helpers for quote/job numbers
CREATE OR REPLACE FUNCTION generate_quote_number(org_id UUID)
RETURNS TEXT AS $$
DECLARE
  year_part TEXT := TO_CHAR(NOW(), 'YYYY');
  seq INT;
BEGIN
  SELECT COUNT(*) + 1 INTO seq FROM quotes
  WHERE organisation_id = org_id AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW());
  RETURN 'SB-' || year_part || '-' || LPAD(seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_job_number(org_id UUID)
RETURNS TEXT AS $$
DECLARE
  year_part TEXT := TO_CHAR(NOW(), 'YYYY');
  seq INT;
BEGIN
  SELECT COUNT(*) + 1 INTO seq FROM jobs
  WHERE organisation_id = org_id AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM NOW());
  RETURN 'JOB-' || year_part || '-' || LPAD(seq::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;
