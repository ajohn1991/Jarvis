-- Jarvis Phase 3: Payments, messaging, reviews, analytics

-- Payments (Stripe)
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  quote_id UUID REFERENCES quotes(id) ON DELETE SET NULL,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  stripe_payment_intent_id TEXT,
  stripe_checkout_session_id TEXT UNIQUE,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'gbp',
  status TEXT NOT NULL DEFAULT 'pending', -- pending, paid, failed, refunded
  payment_type TEXT NOT NULL DEFAULT 'one_off', -- one_off, subscription, deposit
  metadata JSONB NOT NULL DEFAULT '{}',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Subscriptions (Stripe recurring)
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE,
  stripe_customer_id TEXT,
  plan_name TEXT NOT NULL,
  service_type service_type NOT NULL,
  amount_monthly NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active, paused, cancelled, past_due
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Review requests & tracking
CREATE TABLE review_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email',
  status TEXT NOT NULL DEFAULT 'pending', -- pending, sent, clicked, completed, skipped
  review_url TEXT,
  sent_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  rating INT CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Daily AI briefings
CREATE TABLE daily_briefings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  briefing_date DATE NOT NULL,
  content TEXT NOT NULL,
  metrics_snapshot JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, briefing_date)
);

-- Ad spend tracking for analytics
CREATE TABLE ad_spend (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  source TEXT NOT NULL, -- google_ads, facebook, etc.
  amount NUMERIC(12,2) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_payments_org_status ON payments(organisation_id, status, created_at);
CREATE INDEX idx_subscriptions_org ON subscriptions(organisation_id, status);
CREATE INDEX idx_review_requests_job ON review_requests(job_id);
CREATE INDEX idx_daily_briefings_date ON daily_briefings(organisation_id, briefing_date DESC);

-- Updated_at triggers
CREATE TRIGGER payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_briefings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_spend ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members access payments" ON payments
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members access subscriptions" ON subscriptions
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members access review requests" ON review_requests
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members access briefings" ON daily_briefings
  FOR ALL USING (organisation_id = get_user_organisation_id());
CREATE POLICY "Org members access ad spend" ON ad_spend
  FOR ALL USING (organisation_id = get_user_organisation_id());

-- SMS review request automation rule
INSERT INTO automation_rules (organisation_id, key, name, description, trigger_event, delay_hours, channel, subject_template, body_template) VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'job_review_sms',
    'Post-Job Review SMS',
    'SMS review request after job completion',
    'job_completed',
    24,
    'sms',
    NULL,
    'Hi {{full_name}}, thanks for choosing Shine Bright! We''d love a quick Google review: {{review_url}}'
  ),
  (
    'a0000000-0000-4000-8000-000000000001',
    'quote_follow_up_sms',
    'Quote Follow-up SMS',
    'SMS follow-up 2 days after quote sent',
    'quote_sent',
    48,
    'sms',
    NULL,
    'Hi {{full_name}}, just checking in on your {{service_type}} quote ({{quote_number}}) for £{{total}}. Reply or call us anytime!'
  )
ON CONFLICT (organisation_id, key) DO NOTHING;

-- Update org settings with review URL placeholder
UPDATE organisations
SET settings = settings || '{"google_review_url": "https://g.page/r/shine-bright-window-cleaning/review"}'::jsonb
WHERE slug = 'shine-bright';

-- Supabase Storage bucket for job photos (run in Supabase dashboard or via API)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('job-photos', 'job-photos', true);
