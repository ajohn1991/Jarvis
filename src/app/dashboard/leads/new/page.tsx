import { PageHeader } from "@/components/layout/sidebar";
import { LeadForm } from "@/components/leads/lead-form";

export default function NewLeadPage() {
  return (
    <>
      <PageHeader
        title="Add Lead"
        description="Manually capture a new lead"
      />
      <LeadForm />
    </>
  );
}
