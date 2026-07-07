import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { DataTable, LeadRow } from "@/components/ui/data-table";
import { getLeads } from "@/lib/data";

export default async function LeadsPage() {
  const leads = await getLeads();

  return (
    <>
      <PageHeader
        title="Leads"
        description="Manage and track inbound opportunities"
        action={
          <Link href="/dashboard/leads/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Lead
            </Button>
          </Link>
        }
      />

      {leads.length === 0 ? (
        <p className="text-sm text-slate-500">
          No leads yet.{" "}
          <Link href="/dashboard/leads/new" className="text-sky-400 hover:underline">
            Add your first lead
          </Link>{" "}
          or run the seed script in Supabase.
        </p>
      ) : (
        <DataTable
          headers={[
            "Name",
            "Service",
            "Source",
            "Status",
            "Urgency",
            "Score",
            "Est. Value",
            "Follow-up",
          ]}
        >
          {leads.map((lead) => (
            <LeadRow key={lead.id} lead={lead} />
          ))}
        </DataTable>
      )}
    </>
  );
}
