import { PageHeader } from "@/components/layout/sidebar";
import { BriefingPanel } from "@/components/briefing/briefing-panel";

export default function BriefingPage() {
  return (
    <>
      <PageHeader
        title="Daily Briefing"
        description="AI-generated business intelligence and priority actions"
      />
      <BriefingPanel />
    </>
  );
}
