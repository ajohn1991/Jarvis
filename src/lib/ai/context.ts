import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  isBefore,
} from "date-fns";
import type {
  BusinessContext,
  DashboardStats,
  Job,
  Lead,
  Quote,
  Subcontractor,
} from "@/types/database";
import { createClient, createServiceClient } from "@/lib/supabase/server";

const DEFAULT_ORG_ID = "a0000000-0000-4000-8000-000000000001";
const MONTHLY_TARGET = 20000;

export async function getOrganisationIdForRequest(): Promise<string> {
  const orgId = await import("@/lib/supabase/server").then((m) =>
    m.getOrganisationId()
  );
  return orgId ?? DEFAULT_ORG_ID;
}

async function getSupabase() {
  // Use service client when available (server-side with full access)
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createServiceClient();
  }
  return createClient();
}

export async function fetchDashboardStats(
  organisationId: string
): Promise<DashboardStats> {
  const supabase = await getSupabase();
  const now = new Date();

  const [leadsRes, jobsRes, quotesRes, completedJobsRes] = await Promise.all([
    supabase
      .from("leads")
      .select("id, status, follow_up_at")
      .eq("organisation_id", organisationId),
    supabase
      .from("jobs")
      .select("id, scheduled_start, status, revenue")
      .eq("organisation_id", organisationId),
    supabase
      .from("quotes")
      .select("id, status, created_at")
      .eq("organisation_id", organisationId),
    supabase
      .from("jobs")
      .select("revenue, scheduled_start")
      .eq("organisation_id", organisationId)
      .eq("status", "completed"),
  ]);

  const leads = leadsRes.data ?? [];
  const jobs = jobsRes.data ?? [];
  const quotes = quotesRes.data ?? [];
  const completedJobs = completedJobsRes.data ?? [];

  const newLeads = leads.filter((l) => l.status === "new").length;
  const overdueFollowUps = leads.filter(
    (l) =>
      l.follow_up_at &&
      isBefore(new Date(l.follow_up_at), now) &&
      !["won", "lost"].includes(l.status)
  ).length;

  const todaysJobs = jobs.filter((j) => {
    const start = new Date(j.scheduled_start);
    return start >= startOfDay(now) && start <= endOfDay(now);
  }).length;

  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const revenueThisWeek = completedJobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return d >= weekStart && d <= weekEnd;
    })
    .reduce((sum, j) => sum + (j.revenue ?? 0), 0);

  const revenueThisMonth = completedJobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return d >= monthStart && d <= monthEnd;
    })
    .reduce((sum, j) => sum + (j.revenue ?? 0), 0);

  // Also count scheduled/confirmed jobs this month as pipeline revenue
  const pipelineRevenue = jobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return (
        d >= monthStart &&
        d <= monthEnd &&
        ["scheduled", "confirmed", "in_progress", "completed"].includes(j.status)
      );
    })
    .reduce((sum, j) => sum + (j.revenue ?? 0), 0);

  const sentQuotes = quotes.filter((q) =>
    ["sent", "accepted", "rejected"].includes(q.status)
  ).length;
  const acceptedQuotes = quotes.filter((q) => q.status === "accepted").length;
  const quoteConversionRate =
    sentQuotes > 0 ? Math.round((acceptedQuotes / sentQuotes) * 100) : 0;

  const pendingQuotes = quotes.filter((q) =>
    ["draft", "pending_approval", "sent"].includes(q.status)
  ).length;

  const effectiveRevenue = revenueThisMonth > 0 ? revenueThisMonth : pipelineRevenue;

  return {
    newLeads,
    overdueFollowUps,
    todaysJobs,
    revenueThisWeek,
    revenueThisMonth: effectiveRevenue,
    quoteConversionRate,
    pendingQuotes,
    monthlyTarget: MONTHLY_TARGET,
    monthlyTargetProgress: Math.round((effectiveRevenue / MONTHLY_TARGET) * 100),
  };
}

export async function fetchBusinessContext(
  organisationId: string
): Promise<BusinessContext> {
  const supabase = await getSupabase();
  const now = new Date();

  const [stats, jobsRes, leadsRes, quotesRes, subsRes] = await Promise.all([
    fetchDashboardStats(organisationId),
    supabase
      .from("jobs")
      .select("*, customer:customers(*), subcontractor:subcontractors(*)")
      .eq("organisation_id", organisationId)
      .gte("scheduled_start", startOfDay(now).toISOString())
      .lte("scheduled_start", endOfDay(now).toISOString())
      .order("scheduled_start"),
    supabase
      .from("leads")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("quotes")
      .select("*, customer:customers(*), lead:leads(*)")
      .eq("organisation_id", organisationId)
      .in("status", ["draft", "pending_approval", "sent"])
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("subcontractors")
      .select("*")
      .eq("organisation_id", organisationId)
      .eq("is_active", true)
      .order("rating", { ascending: false }),
  ]);

  const allLeads = leadsRes.data ?? [];
  const overdueLeads = allLeads.filter(
    (l: Lead) =>
      l.follow_up_at &&
      isBefore(new Date(l.follow_up_at), now) &&
      !["won", "lost"].includes(l.status)
  );

  return {
    stats: stats,
    todaysJobs: (jobsRes.data ?? []) as Job[],
    recentLeads: allLeads as Lead[],
    overdueLeads: overdueLeads as Lead[],
    pendingQuotes: (quotesRes.data ?? []) as Quote[],
    topSubcontractors: (subsRes.data ?? []) as Subcontractor[],
  };
}

export function buildContextPrompt(context: BusinessContext): string {
  const { stats, todaysJobs, recentLeads, overdueLeads, pendingQuotes, topSubcontractors } =
    context;

  const jobsList =
    todaysJobs.length > 0
      ? todaysJobs
          .map(
            (j) =>
              `- ${j.title} at ${j.postcode ?? "N/A"} (${j.status}) ${j.scheduled_start}`
          )
          .join("\n")
      : "No jobs scheduled today.";

  const leadsList =
    recentLeads.length > 0
      ? recentLeads
          .map(
            (l) =>
              `- ${l.full_name}: ${l.service_type} (${l.status}, score ${l.score}) — ${l.next_action ?? "No action set"}`
          )
          .join("\n")
      : "No recent leads.";

  const overdueList =
    overdueLeads.length > 0
      ? overdueLeads
          .map((l) => `- ${l.full_name}: ${l.next_action ?? "Follow up overdue"}`)
          .join("\n")
      : "No overdue follow-ups.";

  const quotesList =
    pendingQuotes.length > 0
      ? pendingQuotes
          .map((q) => `- ${q.quote_number}: £${q.total} (${q.status})`)
          .join("\n")
      : "No pending quotes.";

  const subsList =
    topSubcontractors.length > 0
      ? topSubcontractors
          .map(
            (s) =>
              `- ${s.full_name}: rating ${s.rating}, ${s.jobs_completed} jobs, ${s.jobs_missed} missed`
          )
          .join("\n")
      : "No subcontractors on file.";

  return `
You are Jarvis, the AI business co-pilot for Shine Bright Window Cleaning (UK exterior cleaning company).
Services: window cleaning, gutter cleaning, pressure washing, roof cleaning, commercial contracts, residential subscriptions.
Currency: GBP (£). Monthly revenue target: £${stats.monthlyTarget}.

## LIVE BUSINESS SNAPSHOT (${new Date().toISOString()})

### KPIs
- New leads: ${stats.newLeads}
- Overdue follow-ups: ${stats.overdueFollowUps}
- Jobs today: ${stats.todaysJobs}
- Revenue this week: £${stats.revenueThisWeek.toFixed(2)}
- Revenue this month: £${stats.revenueThisMonth.toFixed(2)} (${stats.monthlyTargetProgress}% of £${stats.monthlyTarget} target)
- Quote conversion rate: ${stats.quoteConversionRate}%
- Pending quotes: ${stats.pendingQuotes}

### Today's Schedule
${jobsList}

### Recent Leads
${leadsList}

### Overdue Follow-ups
${overdueList}

### Pending Quotes
${quotesList}

### Subcontractor Performance
${subsList}

## INSTRUCTIONS
- Answer using the live data above. Be specific with names, amounts, and dates.
- Give actionable recommendations for growing toward £20k/month revenue.
- Flag urgent items (overdue follow-ups, hot leads, underperforming subcontractors).
- Keep responses concise and business-focused. Use £ for currency.
- If asked to draft a quote, explain pricing logic and suggest next steps.
`.trim();
}
