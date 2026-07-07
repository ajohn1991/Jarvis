import Link from "next/link";
import { Sparkles, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getSubcontractorForProfile } from "@/lib/auth/rbac";
import { PortalJobCard } from "@/components/portal/portal-job-card";
import type { Job } from "@/types/database";

export default async function PortalJobsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Link href="/login" className="text-sky-400 hover:underline">
          Please sign in
        </Link>
      </div>
    );
  }

  const subcontractor = await getSubcontractorForProfile(user.id);

  if (!subcontractor) {
    return (
      <div className="dashboard-bg flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-bold text-white">Portal Access Pending</h1>
          <p className="mt-2 text-sm text-slate-400">
            Your account is not linked to a subcontractor profile yet.
            Ask your admin to link your profile in the subcontractors table.
          </p>
        </div>
      </div>
    );
  }

  const { data: jobs } = await supabase
    .from("jobs")
    .select("*, customer:customers(full_name, phone, email)")
    .eq("subcontractor_id", subcontractor.id)
    .order("scheduled_start", { ascending: true });

  const upcoming = (jobs ?? []).filter(
    (j) => !["completed", "cancelled"].includes(j.status)
  );
  const completed = (jobs ?? []).filter((j) => j.status === "completed");

  return (
    <div className="dashboard-bg min-h-screen">
      <header className="border-b border-slate-800 bg-slate-950/95 px-6 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Jarvis Portal</p>
              <p className="text-xs text-slate-500">{subcontractor.full_name}</p>
            </div>
          </div>
          <form action="/auth/signout" method="post">
            <button className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200">
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-8 space-y-8">
        <section>
          <h2 className="mb-4 text-lg font-semibold text-white">
            Upcoming Jobs ({upcoming.length})
          </h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming jobs assigned.</p>
          ) : (
            <div className="space-y-4">
              {upcoming.map((job) => (
                <PortalJobCard key={job.id} job={job as Job} />
              ))}
            </div>
          )}
        </section>

        {completed.length > 0 && (
          <section>
            <h2 className="mb-4 text-lg font-semibold text-white">
              Completed ({completed.length})
            </h2>
            <div className="space-y-4">
              {completed.slice(0, 5).map((job) => (
                <PortalJobCard key={job.id} job={job as Job} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
