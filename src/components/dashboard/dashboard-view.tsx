import {
  Users,
  Calendar,
  AlertCircle,
  TrendingUp,
  FileText,
  Target,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/input";
import { formatCurrency, formatTime, serviceLabel, statusColor } from "@/lib/utils";
import type { BusinessContext } from "@/types/database";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "sky",
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  accent?: "sky" | "amber" | "emerald" | "red" | "purple";
}) {
  const accents = {
    sky: "from-sky-500/20 to-sky-500/5 text-sky-400",
    amber: "from-amber-500/20 to-amber-500/5 text-amber-400",
    emerald: "from-emerald-500/20 to-emerald-500/5 text-emerald-400",
    red: "from-red-500/20 to-red-500/5 text-red-400",
    purple: "from-purple-500/20 to-purple-500/5 text-purple-400",
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-400">{title}</p>
            <p className="mt-2 text-3xl font-bold text-white">{value}</p>
            {subtitle && (
              <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          <div
            className={`rounded-xl bg-gradient-to-br p-3 ${accents[accent]}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardView({ context }: { context: BusinessContext }) {
  const { stats, todaysJobs, recentLeads, overdueLeads, pendingQuotes } =
    context;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="New Leads"
          value={stats.newLeads}
          subtitle="Awaiting contact"
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Jobs Today"
          value={stats.todaysJobs}
          subtitle="Scheduled & confirmed"
          icon={Calendar}
          accent="emerald"
        />
        <StatCard
          title="Overdue Follow-ups"
          value={stats.overdueFollowUps}
          subtitle="Need attention now"
          icon={AlertCircle}
          accent={stats.overdueFollowUps > 0 ? "red" : "sky"}
        />
        <StatCard
          title="Revenue This Month"
          value={formatCurrency(stats.revenueThisMonth)}
          subtitle={`${stats.monthlyTargetProgress}% of ${formatCurrency(stats.monthlyTarget)} target`}
          icon={TrendingUp}
          accent="purple"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Revenue This Week"
          value={formatCurrency(stats.revenueThisWeek)}
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Quote Conversion"
          value={`${stats.quoteConversionRate}%`}
          subtitle={`${stats.pendingQuotes} pending quotes`}
          icon={FileText}
          accent="amber"
        />
        <StatCard
          title="Monthly Target"
          value={`${stats.monthlyTargetProgress}%`}
          subtitle={`£${(stats.monthlyTarget - stats.revenueThisMonth).toLocaleString()} to go`}
          icon={Target}
          accent="sky"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {todaysJobs.length === 0 ? (
              <p className="text-sm text-slate-500">No jobs scheduled today.</p>
            ) : (
              todaysJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/40 p-4"
                >
                  <div>
                    <p className="font-medium text-slate-200">{job.title}</p>
                    <p className="text-xs text-slate-500">
                      {job.postcode} · {formatTime(job.scheduled_start)} –{" "}
                      {formatTime(job.scheduled_end)}
                    </p>
                  </div>
                  <Badge className={statusColor(job.status)}>
                    {job.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overdue Follow-ups</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {overdueLeads.length === 0 ? (
              <p className="text-sm text-slate-500">All caught up!</p>
            ) : (
              overdueLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-lg border border-red-500/20 bg-red-500/5 p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-200">{lead.full_name}</p>
                    <Badge className={statusColor(lead.urgency)}>
                      {lead.urgency}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {serviceLabel(lead.service_type)} · Score {lead.score}
                  </p>
                  <p className="mt-2 text-sm text-red-300">
                    {lead.next_action ?? "Follow up overdue"}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Leads</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentLeads.slice(0, 5).map((lead) => (
              <div
                key={lead.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 p-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-200">
                    {lead.full_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {serviceLabel(lead.service_type)} · {lead.source}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">{lead.score}</span>
                  <Badge className={statusColor(lead.status)}>
                    {lead.status}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Quotes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingQuotes.length === 0 ? (
              <p className="text-sm text-slate-500">No pending quotes.</p>
            ) : (
              pendingQuotes.slice(0, 5).map((quote) => (
                <div
                  key={quote.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      {quote.quote_number}
                    </p>
                    <p className="text-xs text-slate-500">
                      {serviceLabel(quote.service_type)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-emerald-400">
                      {formatCurrency(quote.total)}
                    </p>
                    <Badge className={statusColor(quote.status)}>
                      {quote.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
