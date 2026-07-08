"use client";

import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { AnalyticsData } from "@/types/database";

const COLORS = ["#0ea5e9", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#6366f1"];

function StatCard({
  title,
  value,
  subtitle,
  accent = "sky",
}: {
  title: string;
  value: string;
  subtitle?: string;
  accent?: string;
}) {
  const accents: Record<string, string> = {
    sky: "text-sky-400",
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    purple: "text-purple-400",
  };
  return (
    <Card>
      <CardContent className="p-6">
        <p className="text-sm text-slate-400">{title}</p>
        <p className={`mt-2 text-2xl font-bold ${accents[accent]}`}>{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-slate-500">Loading analytics...</p>;
  if (!data) return <p className="text-sm text-red-400">Failed to load analytics. Run migration 003.</p>;

  const targetProgress = Math.round(
    (data.revenue.thisMonth / data.revenue.monthlyTarget) * 100
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Revenue This Month"
          value={formatCurrency(data.revenue.thisMonth)}
          subtitle={`${targetProgress}% of ${formatCurrency(data.revenue.monthlyTarget)} target`}
          accent="emerald"
        />
        <StatCard
          title="Net Profit"
          value={formatCurrency(data.profit.netProfit)}
          subtitle={`${data.profit.margin}% margin`}
          accent="sky"
        />
        <StatCard
          title="MRR (Subscriptions)"
          value={formatCurrency(data.subscriptions.mrr)}
          subtitle={`${data.subscriptions.active} active`}
          accent="purple"
        />
        <StatCard
          title="Lead Conversion"
          value={`${data.leads.conversionRate}%`}
          subtitle={`${data.leads.total} total leads`}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue & Profit Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={data.revenue.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                  formatter={(v) => formatCurrency(Number(v))}
                />
                <Line type="monotone" dataKey="revenue" stroke="#0ea5e9" strokeWidth={2} />
                <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leads by Source</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={data.leads.bySource}
                  dataKey="count"
                  nameKey="source"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(props) => {
                    const entry = props as unknown as { source: string; count: number };
                    return `${entry.source}: ${entry.count}`;
                  }}
                >
                  {data.leads.bySource.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue by Service</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.services}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="service" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: "#0f172a", border: "1px solid #1e293b" }}
                  formatter={(v) => formatCurrency(Number(v))}
                />
                <Bar dataKey="revenue" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profit Breakdown (This Month)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Revenue</span>
              <span className="text-emerald-400">{formatCurrency(data.profit.revenue)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Subcontractor Costs</span>
              <span className="text-red-400">-{formatCurrency(data.profit.subcontractorCosts)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Ad Spend</span>
              <span className="text-red-400">-{formatCurrency(data.profit.adSpend)}</span>
            </div>
            <div className="border-t border-slate-700 pt-3 flex justify-between font-semibold">
              <span className="text-slate-200">Net Profit</span>
              <span className="text-emerald-400">{formatCurrency(data.profit.netProfit)}</span>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 uppercase">Subcontractor Performance</p>
              {data.subcontractors.map((s) => (
                <div key={s.name} className="flex justify-between text-xs text-slate-400">
                  <span>{s.name} ({s.rating}★)</span>
                  <span>{s.jobsCompleted} done · {s.jobsMissed} missed</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-slate-500 uppercase">Reviews</p>
              <p className="text-sm text-slate-300">
                {data.reviews.completed} completed · avg {data.reviews.avgRating}★ · {data.reviews.sent} sent
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
