import { PageHeader } from "@/components/layout/sidebar";
import { JobForm } from "@/components/jobs/job-form";
import { getCustomers, getSubcontractors } from "@/lib/data";

export default async function NewJobPage() {
  const [customers, subcontractors] = await Promise.all([
    getCustomers(),
    getSubcontractors(),
  ]);

  return (
    <>
      <PageHeader
        title="Book Job"
        description="Schedule a new job with conflict detection"
      />
      {customers.length === 0 ? (
        <p className="text-sm text-slate-500">
          Add customers first before booking jobs. Run the seed script or convert a lead.
        </p>
      ) : (
        <JobForm customers={customers} subcontractors={subcontractors} />
      )}
    </>
  );
}
