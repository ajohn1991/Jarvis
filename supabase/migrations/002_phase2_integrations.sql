-- Jarvis Phase 2: Integrations, automations, subcontractor portal

-- Link subcontractors to auth profiles
ALTER TABLE subcontractors
  ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_subcontractors_profile
  ON subcontractors(profile_id) WHERE profile_id IS NOT NULL;

-- Google Calendar event ID on jobs
ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS calendar_event_id TEXT,
  ADD COLUMN IF NOT EXISTS calendar_synced_at TIMESTAMPTZ;

-- Gmail message deduplication
ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS external_id TEXT,
  ADD COLUMN IF NOT EXISTS thread_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_external
  ON messages(organisation_id, external_id) WHERE external_id IS NOT NULL;

-- OAuth token storage per organisation
CREATE TABLE integration_connections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL, -- google, twilio, stripe
  account_email TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  scopes TEXT[] DEFAULT '{}',
  metadata JSONB NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, provider)
);

-- Automation rule definitions
CREATE TABLE automation_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  trigger_event TEXT NOT NULL, -- lead_created, quote_sent, job_completed, lead_inactive
  delay_hours INT NOT NULL DEFAULT 0,
  channel TEXT NOT NULL DEFAULT 'email',
  subject_template TEXT,
  body_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, key)
);

-- Scheduled automation executions
CREATE TABLE scheduled_automations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  rule_id UUID NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL, -- lead, quote, job, customer
  entity_id UUID NOT NULL,
  scheduled_for TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, processing, completed, failed, cancelled
  payload JSONB NOT NULL DEFAULT '{}',
  processed_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_scheduled_automations_due
  ON scheduled_automations(organisation_id, status, scheduled_for)
  WHERE status = 'pending';

CREATE INDEX idx_scheduled_automations_entity
  ON scheduled_automations(entity_type, entity_id);

-- Job photos for subcontractor portal
CREATE TABLE job_photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  photo_type TEXT NOT NULL DEFAULT 'after', -- before, after, issue
  storage_path TEXT NOT NULL,
  public_url TEXT,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Triggers
CREATE TRIGGER integration_connections_updated_at
  BEFORE UPDATE ON integration_connections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER automation_rules_updated_at
  BEFORE UPDATE ON automation_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS
ALTER TABLE integration_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members access integrations" ON integration_connections
  FOR ALL USING (organisation_id = get_user_organisation_id());

CREATE POLICY "Org members access automation rules" ON automation_rules
  FOR ALL USING (organisation_id = get_user_organisation_id());

CREATE POLICY "Org members access scheduled automations" ON scheduled_automations
  FOR ALL USING (organisation_id = get_user_organisation_id());

CREATE POLICY "Org members access job photos" ON job_photos
  FOR ALL USING (organisation_id = get_user_organisation_id());

-- Fix subcontractor RLS: link profile to subcontractor record
DROP POLICY IF EXISTS "Subcontractors view assigned jobs" ON jobs;

CREATE POLICY "Subcontractors view assigned jobs" ON jobs
  FOR SELECT USING (
    subcontractor_id IN (
      SELECT s.id FROM subcontractors s
      WHERE s.profile_id = auth.uid()
    )
  );

CREATE POLICY "Subcontractors update assigned jobs" ON jobs
  FOR UPDATE USING (
    subcontractor_id IN (
      SELECT s.id FROM subcontractors s
      WHERE s.profile_id = auth.uid()
    )
  )
  WITH CHECK (
    subcontractor_id IN (
      SELECT s.id FROM subcontractors s
      WHERE s.profile_id = auth.uid()
    )
  );

CREATE POLICY "Subcontractors view own job photos" ON job_photos
  FOR SELECT USING (
    job_id IN (
      SELECT j.id FROM jobs j
      JOIN subcontractors s ON s.id = j.subcontractor_id
      WHERE s.profile_id = auth.uid()
    )
  );

CREATE POLICY "Subcontractors insert job photos" ON job_photos
  FOR INSERT WITH CHECK (
    job_id IN (
      SELECT j.id FROM jobs j
      JOIN subcontractors s ON s.id = j.subcontractor_id
      WHERE s.profile_id = auth.uid()
    )
  );

-- Default automation rules for Shine Bright
INSERT INTO automation_rules (organisation_id, key, name, description, trigger_event, delay_hours, channel, subject_template, body_template) VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'new_lead_reply',
    'New Lead Auto-Reply',
    'Send acknowledgement when a new lead is received',
    'lead_created',
    0,
    'email',
    'Thanks for contacting Shine Bright Window Cleaning',
    'Hi {{full_name}},\n\nThank you for getting in touch about {{service_type}}. We''ve received your enquiry and will be back to you shortly with a quote.\n\nBest regards,\nShine Bright Window Cleaning'
  ),
  (
    'a0000000-0000-4000-8000-000000000001',
    'quote_follow_up_2d',
    'Quote Follow-up (2 days)',
    'Follow up on quotes sent but not accepted after 2 days',
    'quote_sent',
    48,
    'email',
    'Following up on your quote from Shine Bright',
    'Hi {{full_name}},\n\nJust checking in on the quote we sent for {{service_type}} ({{quote_number}}) totalling £{{total}}.\n\nHappy to answer any questions or adjust the quote if needed.\n\nBest regards,\nShine Bright Window Cleaning'
  ),
  (
    'a0000000-0000-4000-8000-000000000001',
    'job_review_request',
    'Post-Job Review Request',
    'Ask for a Google review after job completion',
    'job_completed',
    24,
    'email',
    'How did we do? — Shine Bright Window Cleaning',
    'Hi {{full_name}},\n\nWe hope you''re happy with your recent {{service_type}} service. If you have a moment, we''d really appreciate a Google review — it helps our small business grow.\n\nThank you!\nShine Bright Window Cleaning'
  ),
  (
    'a0000000-0000-4000-8000-000000000001',
    'lead_inactive_90d',
    'Reactivation (90 days)',
    'Re-engage customers inactive for 90 days',
    'customer_inactive',
    0,
    'email',
    'Time for a refresh? — Shine Bright Window Cleaning',
    'Hi {{full_name}},\n\nIt''s been a while since we last cleaned your property. We''d love to help keep things sparkling — reply to this email for a quick quote.\n\nBest regards,\nShine Bright Window Cleaning'
  )
ON CONFLICT (organisation_id, key) DO NOTHING;
