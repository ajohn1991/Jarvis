import OpenAI from "openai";
import { format } from "date-fns";
import { createServiceClient } from "@/lib/supabase/server";
import { fetchAnalytics } from "@/lib/analytics/metrics";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

export async function generateDailyBriefing(organisationId?: string) {
  const orgId = organisationId ?? (await getOrganisationIdForRequest());
  const analytics = await fetchAnalytics(orgId);
  const today = format(new Date(), "yyyy-MM-dd");

  const supabase = await createServiceClient();

  // Return cached briefing if already generated today
  const { data: existing } = await supabase
    .from("daily_briefings")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("briefing_date", today)
    .single();

  if (existing) return existing;

  const prompt = `You are Jarvis, AI business co-pilot for Shine Bright Window Cleaning (UK).
Generate a concise daily business briefing for ${format(new Date(), "EEEE, d MMMM yyyy")}.

## METRICS
- Revenue this month: £${analytics.revenue.thisMonth.toFixed(2)} (target: £${analytics.revenue.monthlyTarget})
- Revenue last month: £${analytics.revenue.lastMonth.toFixed(2)}
- Revenue this week: £${analytics.revenue.thisWeek.toFixed(2)}
- Net profit this month: £${analytics.profit.netProfit.toFixed(2)} (${analytics.profit.margin}% margin)
- Lead conversion rate: ${analytics.leads.conversionRate}%
- Total leads: ${analytics.leads.total}
- Active subscriptions: ${analytics.subscriptions.active} (MRR: £${analytics.subscriptions.mrr})
- Reviews: ${analytics.reviews.completed} completed, avg ${analytics.reviews.avgRating}★

## LEAD SOURCES
${analytics.leads.bySource.map((s) => `- ${s.source}: ${s.count}`).join("\n")}

## TOP SERVICES
${analytics.services.map((s) => `- ${s.service}: £${s.revenue.toFixed(2)} (${s.jobs} jobs)`).join("\n")}

## SUBCONTRACTORS
${analytics.subcontractors.map((s) => `- ${s.name}: ${s.jobsCompleted} done, ${s.jobsMissed} missed, ${s.rating}★`).join("\n")}

Structure your briefing as:
1. **Headline** — one sentence on today's focus
2. **Revenue & Targets** — progress toward £20k/month
3. **Priority Actions** — top 3 things to do today
4. **Risks & Opportunities** — bottlenecks, weak points, growth opportunities
5. **Recommendations** — specific actions to improve profit and hit targets

Be direct, specific, and actionable. Use £ for currency.`;

  if (!process.env.OPENAI_API_KEY) {
    const fallback = `## Daily Briefing — ${today}\n\nRevenue this month: £${analytics.revenue.thisMonth.toFixed(2)} (${Math.round((analytics.revenue.thisMonth / analytics.revenue.monthlyTarget) * 100)}% of £${analytics.revenue.monthlyTarget} target).\n\n**Priority:** Chase overdue leads, confirm today's jobs, follow up pending quotes.\n\n*Connect OPENAI_API_KEY for AI-generated briefings.*`;

    const { data } = await supabase
      .from("daily_briefings")
      .insert({
        organisation_id: orgId,
        briefing_date: today,
        content: fallback,
        metrics_snapshot: analytics,
      })
      .select()
      .single();

    return data;
  }

  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: "You are a UK business advisor for a window cleaning company." },
      { role: "user", content: prompt },
    ],
    temperature: 0.5,
    max_tokens: 1200,
  });

  const content = response.choices[0]?.message?.content ?? "Briefing generation failed.";

  const { data } = await supabase
    .from("daily_briefings")
    .insert({
      organisation_id: orgId,
      briefing_date: today,
      content,
      metrics_snapshot: analytics,
    })
    .select()
    .single();

  return data;
}
