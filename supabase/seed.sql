-- Seed data for local development and demos
-- Run AFTER 001_initial_schema.sql

INSERT INTO organisations (id, name, slug, settings) VALUES (
  'a0000000-0000-4000-8000-000000000001',
  'Shine Bright Window Cleaning',
  'shine-bright',
  '{
    "currency": "GBP",
    "vat_rate": 20,
    "monthly_revenue_target": 20000,
    "default_subcontractor_payout_pct": 60,
    "pricing": {
      "window_cleaning": { "house_base": 45, "flat_base": 35, "per_bedroom": 8 },
      "gutter_cleaning": { "house_base": 85, "bungalow_base": 70 },
      "pressure_washing": { "per_sqm": 3.5, "min_charge": 120 },
      "roof_cleaning": { "house_base": 350, "bungalow_base": 280 },
      "commercial": { "hourly_rate": 55, "min_hours": 2 },
      "residential_subscription": { "monthly_discount_pct": 15 }
    }
  }'::jsonb
) ON CONFLICT (slug) DO NOTHING;

-- Sample subcontractors
INSERT INTO subcontractors (organisation_id, full_name, email, phone, payout_percentage, service_areas, rating, jobs_completed) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Mike Thompson', 'mike@example.com', '07700 900001', 60, ARRAY['SW1', 'SW2', 'SW3'], 4.8, 142),
  ('a0000000-0000-4000-8000-000000000001', 'Sarah Jenkins', 'sarah@example.com', '07700 900002', 65, ARRAY['E1', 'E2', 'E3', 'E14'], 4.9, 98),
  ('a0000000-0000-4000-8000-000000000001', 'Dave Wilson', 'dave@example.com', '07700 900003', 55, ARRAY['N1', 'N4', 'N7'], 4.2, 67)
ON CONFLICT DO NOTHING;

-- Sample customers
INSERT INTO customers (id, organisation_id, full_name, email, phone, address_line1, city, postcode, property_type, customer_type, lifetime_value) VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'James Mitchell', 'james@example.com', '07711 111111', '12 Oak Avenue', 'London', 'SW1A 1AA', 'house', 'residential', 540),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Riverside Offices Ltd', 'facilities@riverside.co.uk', '020 7123 4567', '45 Commercial Road', 'London', 'E1 6AN', 'commercial', 'commercial', 2400),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Helen Carter', 'helen@example.com', '07722 222222', '8 Maple Close', 'London', 'N1 5QT', 'bungalow', 'residential', 285)
ON CONFLICT DO NOTHING;

-- Sample leads
INSERT INTO leads (organisation_id, full_name, email, phone, source, status, service_type, urgency, score, postcode, city, property_type, estimated_value, next_action, follow_up_at, message) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Tom Richards', 'tom@example.com', '07733 333333', 'website', 'new', 'window_cleaning', 'high', 78, 'SW4 7AA', 'London', 'house', 65, 'Call within 2 hours — hot lead from Google Ads', NOW() - INTERVAL '2 hours', 'Need windows cleaned before open house this weekend'),
  ('a0000000-0000-4000-8000-000000000001', 'Greenfield Estate Agents', 'ops@greenfield.co.uk', '020 7999 1234', 'email', 'contacted', 'commercial', 'medium', 85, 'EC2A 4NE', 'London', 'commercial', 450, 'Send commercial proposal — 3 properties monthly', NOW() + INTERVAL '1 day', 'Looking for monthly window cleaning across 3 branches'),
  ('a0000000-0000-4000-8000-000000000001', 'Patricia Wong', 'pat@example.com', NULL, 'facebook', 'quoted', 'gutter_cleaning', 'low', 55, 'N7 8JR', 'London', 'house', 95, 'Follow up on quote sent 3 days ago', NOW() - INTERVAL '1 day', 'Gutters overflowing after recent storms'),
  ('a0000000-0000-4000-8000-000000000001', 'Andrew Blake', 'andrew@example.com', '07744 444444', 'google_ads', 'new', 'pressure_washing', 'medium', 62, 'E14 9SH', 'London', 'house', 180, 'Draft quote for driveway + patio', NOW() + INTERVAL '4 hours', 'Driveway and patio need pressure washing'),
  ('a0000000-0000-4000-8000-000000000001', 'Sunrise Care Home', 'manager@sunrisecare.org', '020 8555 9999', 'referral', 'new', 'commercial', 'urgent', 92, 'SE1 2AA', 'London', 'commercial', 800, 'Priority — commercial lead, prepare site visit', NOW(), 'Need regular exterior cleaning for care home — compliance requirement')
ON CONFLICT DO NOTHING;

-- Sample quotes
INSERT INTO quotes (organisation_id, customer_id, quote_number, status, service_type, frequency, property_type, subtotal, vat_amount, total, valid_until, pricing_breakdown) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'SB-2026-0001', 'accepted', 'window_cleaning', 'quarterly', 'house', 54.00, 10.80, 64.80, CURRENT_DATE + 14, '{"base": 45, "bedrooms": 1, "frequency_discount": 0}'::jsonb),
  ('a0000000-0000-4000-8000-000000000001', NULL, 'SB-2026-0002', 'sent', 'gutter_cleaning', 'one_off', 'house', 85.00, 17.00, 102.00, CURRENT_DATE + 7, '{"base": 85}'::jsonb),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'SB-2026-0003', 'pending_approval', 'commercial', 'monthly', 'commercial', 440.00, 88.00, 528.00, CURRENT_DATE + 30, '{"hours": 8, "hourly_rate": 55}'::jsonb)
ON CONFLICT DO NOTHING;

-- Sample jobs (today + upcoming)
INSERT INTO jobs (organisation_id, customer_id, quote_id, job_number, status, service_type, title, address_line1, city, postcode, scheduled_start, scheduled_end, revenue, subcontractor_payout) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', NULL, 'JOB-2026-0001', 'confirmed', 'window_cleaning', 'Quarterly window clean', '12 Oak Avenue', 'London', 'SW1A 1AA', DATE_TRUNC('day', NOW()) + INTERVAL '9 hours', DATE_TRUNC('day', NOW()) + INTERVAL '10 hours', 64.80, 38.88),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', NULL, 'JOB-2026-0002', 'scheduled', 'commercial', 'Monthly office clean', '45 Commercial Road', 'London', 'E1 6AN', DATE_TRUNC('day', NOW()) + INTERVAL '13 hours', DATE_TRUNC('day', NOW()) + INTERVAL '16 hours', 528.00, 316.80),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', NULL, 'JOB-2026-0003', 'scheduled', 'gutter_cleaning', 'Gutter clean', '8 Maple Close', 'London', 'N1 5QT', DATE_TRUNC('day', NOW()) + INTERVAL '1 day' + INTERVAL '10 hours', DATE_TRUNC('day', NOW()) + INTERVAL '1 day' + INTERVAL '11 hours 30 minutes', 102.00, 55.10)
ON CONFLICT DO NOTHING;
