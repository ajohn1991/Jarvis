import { PageHeader } from "@/components/layout/sidebar";
import { AutomationsPanel } from "@/components/automations/automations-panel";

export default function AutomationsPage() {
  return (
    <>
      <PageHeader
        title="Automations"
        description="Follow-up sequences, scheduled messages, and automation logs"
      />
      <AutomationsPanel />
    </>
  );
}
