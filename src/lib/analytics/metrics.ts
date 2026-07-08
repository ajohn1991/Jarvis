import { createServiceClient } from "@/lib/supabase/server";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  subMonths,
  format,
} from "date-fns";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

import type { AnalyticsData } from "@/types/database";

export type { AnalyticsData };

export async function fetchAnalytics(organisationId?: string): Promise<AnalyticsData> {
  const supabase = await createServiceClient();
  const orgId = organisationId ?? DEFAULT_ORG;
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const lastMonthStart = startOfMonth(subMonths(now, 1));
  const lastMonthEnd = endOfMonth(subMonths(now, 1));
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [
    jobsRes,
    leadsRes,
    paymentsRes,
    subsRes,
    reviewsRes,
    adSpendRes,
    subcontractorsRes,
    orgRes,
  ] = await Promise.all([
    supabase.from("jobs").select("*").eq("organisation_id", orgId),
    supabase.from("leads").select("*").eq("organisation_id", orgId),
    supabase.from("payments").select("*").eq("organisation_id", orgId).eq("status", "paid"),
    supabase.from("subscriptions").select("*").eq("organisation_id", orgId).eq("status", "active"),
    supabase.from("review_requests").select("*").eq("organisation_id", orgId),
    supabase.from("ad_spend").select("*").eq("organisation_id", orgId),
    supabase.from("subcontractors").select("*").eq("organisation_id", orgId),
    supabase.from("organisations").select("settings").eq("id", orgId).single(),
  ]);

  const jobs = jobsRes.data ?? [];
  const leads = leadsRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const subscriptions = subsRes.data ?? [];
  const reviews = reviewsRes.data ?? [];
  const adSpend = adSpendRes.data ?? [];
  const subcontractors = subcontractorsRes.data ?? [];
  const monthlyTarget = (orgRes.data?.settings as Record<string, number>)?.monthly_revenue_target ?? 20000;

  const completedJobs = jobs.filter((j) => j.status === "completed");

  const revenueThisMonth = completedJobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return d >= monthStart && d <= monthEnd;
    })
    .reduce((s, j) => s + (j.revenue ?? 0), 0);

  const revenueLastMonth = completedJobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return d >= lastMonthStart && d <= lastMonthEnd;
    })
    .reduce((s, j) => s + (j.revenue ?? 0), 0);

  const revenueThisWeek = completedJobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return d >= weekStart && d <= weekEnd;
    })
    .reduce((s, j) => s + (j.revenue ?? 0), 0);

  const subcontractorCosts = completedJobs
    .filter((j) => {
      const d = new Date(j.scheduled_start);
      return d >= monthStart && d <= monthEnd;
    })
    .reduce((s, j) => s + (j.subcontractor_payout ?? 0), 0);

  const adSpendThisMonth = adSpend
    .filter((a) => {
      const start = new Date(a.period_start);
      return start >= monthStart && start <= monthEnd;
    })
    .reduce((s, a) => s + a.amount, 0);

  const netProfit = revenueThisMonth - subcontractorCosts - adSpendThisMonth;

  // Monthly trend (last 6 months)
  const trend = [];
  for (let i = 5; i >= 0; i--) {
    const mStart = startOfMonth(subMonths(now, i));
    const mEnd = endOfMonth(subMonths(now, i));
    const monthRevenue = completedJobs
      .filter((j) => {
        const d = new Date(j.scheduled_start);
        return d >= mStart && d <= mEnd;
      })
      .reduce((s, j) => s + (j.revenue ?? 0), 0);
    const monthCosts = completedJobs
      .filter((j) => {
        const d = new Date(j.scheduled_start);
        return d >= mStart && d <= mEnd;
      })
      .reduce((s, j) => s + (j.subcontractor_payout ?? 0), 0);
    trend.push({
      month: format(mStart, "MMM yy"),
      revenue: monthRevenue,
      profit: monthRevenue - monthCosts,
    });
  }

  // Leads by source
  const sourceMap: Record<string, number> = {};
  leads.forEach((l) => {
    sourceMap[l.source] = (sourceMap[l.source] ?? 0) + 1;
  });

  const statusMap: Record<string, number> = {};
  leads.forEach((l) => {
    statusMap[l.status] = (statusMap[l.status] ?? 0) + 1;
  });

  const sentQuotes = leads.filter((l) => ["quoted", "won"].includes(l.status)).length;
  const wonLeads = leads.filter((l) => l.status === "won").length;
  const conversionRate = sentQuotes > 0 ? Math.round((wonLeads / sentQuotes) * 100) : 0;

  // Revenue by service
  const serviceMap: Record<string, { revenue: number; jobs: number }> = {};
  completedJobs.forEach((j) => {
    if (!serviceMap[j.service_type]) serviceMap[j.service_type] = { revenue: 0, jobs: 0 };
    serviceMap[j.service_type].revenue += j.revenue ?? 0;
    serviceMap[j.service_type].jobs += 1;
  });

  const completedReviews = reviews.filter((r) => r.status === "completed");
  const avgRating =
    completedReviews.length > 0
      ? completedReviews.reduce((s, r) => s + (r.rating ?? 0), 0) / completedReviews.length
      : 0;

  const mrr = subscriptions.reduce((s, sub) => s + sub.amount_monthly, 0);

  return {
    revenue: {
      thisMonth: revenueThisMonth,
      lastMonth: revenueLastMonth,
      thisWeek: revenueThisWeek,
      monthlyTarget,
      trend,
    },
    leads: {
      total: leads.length,
      bySource: Object.entries(sourceMap).map(([source, count]) => ({ source, count })),
      conversionRate,
      byStatus: Object.entries(statusMap).map(([status, count]) => ({ status, count })),
    },
    services: Object.entries(serviceMap).map(([service, data]) => ({
      service,
      ...data,
    })),
    subcontractors: subcontractors.map((s) => ({
      name: s.full_name,
      jobsCompleted: s.jobs_completed,
      jobsMissed: s.jobs_missed,
      rating: s.rating,
      payout: s.payout_percentage,
    })),
    subscriptions: {
      active: subscriptions.length,
      mrr,
    },
    reviews: {
      sent: reviews.filter((r) => r.status !== "pending").length,
      completed: completedReviews.length,
      avgRating: Math.round(avgRating * 10) / 10,
    },
    profit: {
      revenue: revenueThisMonth,
      subcontractorCosts,
      adSpend: adSpendThisMonth,
      netProfit,
      margin: revenueThisMonth > 0 ? Math.round((netProfit / revenueThisMonth) * 100) : 0,
    },
  };
}
