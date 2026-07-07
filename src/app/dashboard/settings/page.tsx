import { Suspense } from "react";
import { PageHeader } from "@/components/layout/sidebar";
import { IntegrationsPanel } from "@/components/settings/integrations-panel";

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Integrations"
        description="Connect Gmail, Google Calendar, and manage sync"
      />
      <Suspense fallback={<p className="text-sm text-slate-500">Loading...</p>}>
        <IntegrationsPanel />
      </Suspense>
    </>
  );
}
