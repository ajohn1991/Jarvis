import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { DataTable, JobRow } from "@/components/ui/data-table";
import { getJobs } from "@/lib/data";

export default async function JobsPage() {
  const jobs = await getJobs();

  return (
    <>
      <PageHeader
        title="Jobs"
        description="Schedule and manage bookings"
        action={
          <Link href="/dashboard/jobs/new">
            <Button>
              <Plus className="h-4 w-4" />
              Book Job
            </Button>
          </Link>
        }
      />

      {jobs.length === 0 ? (
        <p className="text-sm text-slate-500">
          No jobs scheduled.{" "}
          <Link href="/dashboard/jobs/new" className="text-sky-400 hover:underline">
            Book your first job
          </Link>
        </p>
      ) : (
        <DataTable
          headers={[
            "Job #",
            "Title",
            "Customer",
            "Postcode",
            "Scheduled",
            "Status",
            "Revenue",
            "Subcontractor",
          ]}
        >
          {jobs.map((job) => (
            <JobRow key={job.id} job={job} />
          ))}
        </DataTable>
      )}
    </>
  );
}
