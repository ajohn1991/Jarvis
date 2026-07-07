import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLead } from "@/lib/data";
import { formatCurrency, formatDate, serviceLabel, statusColor } from "@/lib/utils";

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lead = await getLead(id);

  if (!lead) notFound();

  return (
    <>
      <PageHeader
        title={lead.full_name}
        description={`Lead · ${serviceLabel(lead.service_type)}`}
        action={
          <Link href={`/dashboard/quotes/new?leadId=${lead.id}`}>
            <Button>Create Quote</Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Lead Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex gap-2">
              <Badge className={statusColor(lead.status)}>{lead.status}</Badge>
              <Badge className={statusColor(lead.urgency)}>{lead.urgency}</Badge>
              <span className="text-slate-400">Score: {lead.score}</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-slate-500">Email</p>
                <p className="text-slate-200">{lead.email ?? "—"}</p>
              </div>
              <div>
                <p className="text-slate-500">Phone</p>
                <p className="text-slate-200">{lead.phone ?? "—"}</p>
              </div>
              <div>
                <p className="text-slate-500">Source</p>
                <p className="text-slate-200 capitalize">{lead.source.replace(/_/g, " ")}</p>
              </div>
              <div>
                <p className="text-slate-500">Est. Value</p>
                <p className="text-emerald-400">
                  {lead.estimated_value ? formatCurrency(lead.estimated_value) : "—"}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Postcode</p>
                <p className="text-slate-200">{lead.postcode ?? "—"}</p>
              </div>
              <div>
                <p className="text-slate-500">Follow-up</p>
                <p className="text-slate-200">
                  {lead.follow_up_at ? formatDate(lead.follow_up_at) : "—"}
                </p>
              </div>
            </div>
            {lead.message && (
              <div>
                <p className="text-slate-500">Message</p>
                <p className="text-slate-300">{lead.message}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recommended Action</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-200">{lead.next_action ?? "No action set"}</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
