import { PageHeader } from "@/components/layout/sidebar";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { fetchBusinessContext, getOrganisationIdForRequest } from "@/lib/ai/context";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  let context;
  let setupRequired = false;

  try {
    const orgId = await getOrganisationIdForRequest();
    context = await fetchBusinessContext(orgId);
  } catch {
    setupRequired = true;
  }

  if (setupRequired || !context) {
    return (
      <>
        <PageHeader
          title="Dashboard"
          description="Your real-time business command centre"
        />
        <Card>
          <CardContent className="p-8">
            <h2 className="text-lg font-semibold text-white">Setup Required</h2>
            <p className="mt-2 text-sm text-slate-400">
              Connect Supabase and run the database migration to see live data.
              See <code className="text-sky-400">README.md</code> for setup steps.
            </p>
            <div className="mt-4 flex gap-2">
              <Link href="/dashboard/leads/new">
                <Button>Try Lead Form</Button>
              </Link>
              <Link href="/dashboard/chat">
                <Button variant="outline">Open AI Chat</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your real-time business command centre"
        action={
          <Link href="/dashboard/chat">
            <Button>Ask Jarvis</Button>
          </Link>
        }
      />
      <DashboardView context={context} />
    </>
  );
}
