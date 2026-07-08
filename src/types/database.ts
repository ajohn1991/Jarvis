// Database types mirroring supabase/migrations/001_initial_schema.sql

export type UserRole = "admin" | "staff" | "subcontractor";

export type LeadSource =
  | "website"
  | "email"
  | "phone"
  | "whatsapp"
  | "facebook"
  | "google_ads"
  | "manual"
  | "referral";

export type LeadStatus =
  | "new"
  | "contacted"
  | "quoted"
  | "won"
  | "lost"
  | "nurture";

export type ServiceType =
  | "window_cleaning"
  | "gutter_cleaning"
  | "pressure_washing"
  | "roof_cleaning"
  | "commercial"
  | "residential_subscription";

export type QuoteStatus =
  | "draft"
  | "pending_approval"
  | "sent"
  | "accepted"
  | "rejected"
  | "expired";

export type JobStatus =
  | "scheduled"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export type Urgency = "low" | "medium" | "high" | "urgent";

export type PropertyType =
  | "house"
  | "flat"
  | "bungalow"
  | "commercial"
  | "industrial"
  | "other";

export interface Organisation {
  id: string;
  name: string;
  slug: string;
  settings: OrganisationSettings;
  created_at: string;
  updated_at: string;
}

export interface OrganisationSettings {
  currency?: string;
  vat_rate?: number;
  monthly_revenue_target?: number;
  default_subcontractor_payout_pct?: number;
  pricing?: Record<string, Record<string, number>>;
}

export interface Profile {
  id: string;
  organisation_id: string;
  role: UserRole;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  organisation_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  postcode: string | null;
  property_type: PropertyType | null;
  customer_type: string;
  notes: string | null;
  tags: string[];
  lifetime_value: number;
  last_service_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Lead {
  id: string;
  organisation_id: string;
  customer_id: string | null;
  assigned_to: string | null;
  source: LeadSource;
  status: LeadStatus;
  service_type: ServiceType;
  urgency: Urgency;
  score: number;
  full_name: string;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  city: string | null;
  postcode: string | null;
  property_type: PropertyType | null;
  message: string | null;
  estimated_value: number | null;
  next_action: string | null;
  follow_up_at: string | null;
  converted_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Quote {
  id: string;
  organisation_id: string;
  lead_id: string | null;
  customer_id: string | null;
  created_by: string | null;
  quote_number: string;
  status: QuoteStatus;
  service_type: ServiceType;
  frequency: string;
  property_type: PropertyType | null;
  access_difficulty: string;
  subtotal: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  notes: string | null;
  internal_notes: string | null;
  valid_until: string | null;
  sent_at: string | null;
  accepted_at: string | null;
  pricing_breakdown: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  quote_line_items?: QuoteLineItem[];
  customer?: Customer | null;
  lead?: Lead | null;
}

export interface QuoteLineItem {
  id: string;
  quote_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  sort_order: number;
  created_at: string;
}

export interface Job {
  id: string;
  organisation_id: string;
  quote_id: string | null;
  customer_id: string;
  lead_id: string | null;
  subcontractor_id: string | null;
  job_number: string;
  status: JobStatus;
  service_type: ServiceType;
  title: string;
  description: string | null;
  address_line1: string | null;
  city: string | null;
  postcode: string | null;
  scheduled_start: string;
  scheduled_end: string;
  actual_start: string | null;
  actual_end: string | null;
  revenue: number;
  subcontractor_payout: number;
  customer_notes: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  customer?: Customer;
  subcontractor?: Subcontractor;
  calendar_event_id?: string | null;
  calendar_synced_at?: string | null;
}

export interface Subcontractor {
  id: string;
  organisation_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  payout_percentage: number;
  service_areas: string[];
  is_active: boolean;
  rating: number;
  jobs_completed: number;
  jobs_missed: number;
  notes: string | null;
  profile_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  newLeads: number;
  overdueFollowUps: number;
  todaysJobs: number;
  revenueThisWeek: number;
  revenueThisMonth: number;
  quoteConversionRate: number;
  pendingQuotes: number;
  monthlyTarget: number;
  monthlyTargetProgress: number;
}

export interface BusinessContext {
  stats: DashboardStats;
  todaysJobs: Job[];
  recentLeads: Lead[];
  overdueLeads: Lead[];
  pendingQuotes: Quote[];
  topSubcontractors: Subcontractor[];
}

export interface IntegrationConnection {
  id: string;
  organisation_id: string;
  provider: string;
  account_email: string | null;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: string | null;
  scopes: string[];
  metadata: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AutomationRule {
  id: string;
  organisation_id: string;
  key: string;
  name: string;
  description: string | null;
  trigger_event: string;
  delay_hours: number;
  channel: string;
  subject_template: string | null;
  body_template: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ScheduledAutomation {
  id: string;
  organisation_id: string;
  rule_id: string;
  entity_type: string;
  entity_id: string;
  scheduled_for: string;
  status: string;
  payload: Record<string, unknown>;
  processed_at: string | null;
  error_message: string | null;
  created_at: string;
}

export interface AutomationLog {
  id: string;
  organisation_id: string;
  automation_key: string;
  trigger_entity: string | null;
  trigger_id: string | null;
  status: string;
  payload: Record<string, unknown>;
  error_message: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  organisation_id: string;
  customer_id: string | null;
  lead_id: string | null;
  channel: string;
  direction: string;
  subject: string | null;
  body: string;
  status: string;
  external_id: string | null;
  thread_id: string | null;
  sent_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AnalyticsData {
  revenue: {
    thisMonth: number;
    lastMonth: number;
    thisWeek: number;
    monthlyTarget: number;
    trend: Array<{ month: string; revenue: number; profit: number }>;
  };
  leads: {
    total: number;
    bySource: Array<{ source: string; count: number }>;
    conversionRate: number;
    byStatus: Array<{ status: string; count: number }>;
  };
  services: Array<{ service: string; revenue: number; jobs: number }>;
  subcontractors: Array<{
    name: string;
    jobsCompleted: number;
    jobsMissed: number;
    rating: number;
    payout: number;
  }>;
  subscriptions: { active: number; mrr: number };
  reviews: { sent: number; completed: number; avgRating: number };
  profit: {
    revenue: number;
    subcontractorCosts: number;
    adSpend: number;
    netProfit: number;
    margin: number;
  };
}

export interface Payment {
  id: string;
  organisation_id: string;
  quote_id: string | null;
  amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface DailyBriefing {
  id: string;
  briefing_date: string;
  content: string;
  metrics_snapshot: Record<string, unknown>;
  created_at: string;
}
