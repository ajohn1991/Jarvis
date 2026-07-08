import { PageHeader } from "@/components/layout/sidebar";
import { AnalyticsDashboard } from "@/components/analytics/analytics-dashboard";

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader
        title="Analytics"
        description="Revenue, profit, lead sources, and performance insights"
      />
      <AnalyticsDashboard />
    </>
  );
}
