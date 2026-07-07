import Link from "next/link";
import { Badge } from "@/components/ui/input";
import { formatCurrency, formatDate, formatDateTime, serviceLabel, statusColor } from "@/lib/utils";

export function DataTable({
  headers,
  children,
  emptyMessage,
}: {
  headers: string[];
  children: React.ReactNode;
  emptyMessage?: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/80">
              {headers.map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">{children}</tbody>
        </table>
      </div>
      {!children && emptyMessage && (
        <p className="p-8 text-center text-sm text-slate-500">{emptyMessage}</p>
      )}
    </div>
  );
}

export function LeadRow({
  lead,
}: {
  lead: {
    id: string;
    full_name: string;
    service_type: string;
    source: string;
    status: string;
    urgency: string;
    score: number;
    estimated_value: number | null;
    follow_up_at: string | null;
    created_at: string;
  };
}) {
  return (
    <tr className="hover:bg-slate-900/40 transition-colors">
      <td className="px-4 py-3">
        <Link href={`/dashboard/leads/${lead.id}`} className="font-medium text-sky-400 hover:underline">
          {lead.full_name}
        </Link>
      </td>
      <td className="px-4 py-3 text-slate-300">{serviceLabel(lead.service_type)}</td>
      <td className="px-4 py-3 text-slate-400 capitalize">{lead.source.replace(/_/g, " ")}</td>
      <td className="px-4 py-3">
        <Badge className={statusColor(lead.status)}>{lead.status}</Badge>
      </td>
      <td className="px-4 py-3">
        <Badge className={statusColor(lead.urgency)}>{lead.urgency}</Badge>
      </td>
      <td className="px-4 py-3 text-slate-300">{lead.score}</td>
      <td className="px-4 py-3 text-emerald-400">
        {lead.estimated_value ? formatCurrency(lead.estimated_value) : "—"}
      </td>
      <td className="px-4 py-3 text-slate-400">
        {lead.follow_up_at ? formatDate(lead.follow_up_at) : "—"}
      </td>
    </tr>
  );
}

export function CustomerRow({
  customer,
}: {
  customer: {
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    postcode: string | null;
    customer_type: string;
    property_type: string | null;
    lifetime_value: number;
  };
}) {
  return (
    <tr className="hover:bg-slate-900/40 transition-colors">
      <td className="px-4 py-3 font-medium text-slate-200">{customer.full_name}</td>
      <td className="px-4 py-3 text-slate-400">{customer.email ?? "—"}</td>
      <td className="px-4 py-3 text-slate-400">{customer.phone ?? "—"}</td>
      <td className="px-4 py-3 text-slate-400">{customer.postcode ?? "—"}</td>
      <td className="px-4 py-3 capitalize text-slate-400">{customer.customer_type}</td>
      <td className="px-4 py-3 text-emerald-400">{formatCurrency(customer.lifetime_value)}</td>
    </tr>
  );
}

export function QuoteRow({
  quote,
  action,
}: {
  quote: {
    id: string;
    quote_number: string;
    service_type: string;
    status: string;
    total: number;
    valid_until: string | null;
    created_at: string;
  };
  action?: React.ReactNode;
}) {
  return (
    <tr className="hover:bg-slate-900/40 transition-colors">
      <td className="px-4 py-3 font-medium text-sky-400">{quote.quote_number}</td>
      <td className="px-4 py-3 text-slate-300">{serviceLabel(quote.service_type)}</td>
      <td className="px-4 py-3">
        <Badge className={statusColor(quote.status)}>
          {quote.status.replace(/_/g, " ")}
        </Badge>
      </td>
      <td className="px-4 py-3 font-semibold text-emerald-400">{formatCurrency(quote.total)}</td>
      <td className="px-4 py-3 text-slate-400">
        {quote.valid_until ? formatDate(quote.valid_until) : "—"}
      </td>
      <td className="px-4 py-3 text-slate-400">{formatDate(quote.created_at)}</td>
      {action !== undefined && <td className="px-4 py-3">{action}</td>}
    </tr>
  );
}

export function JobRow({
  job,
}: {
  job: {
    id: string;
    job_number: string;
    title: string;
    postcode: string | null;
    status: string;
    scheduled_start: string;
    scheduled_end: string;
    revenue: number;
    customer?: { full_name: string } | null;
    subcontractor?: { full_name: string } | null;
  };
}) {
  return (
    <tr className="hover:bg-slate-900/40 transition-colors">
      <td className="px-4 py-3 font-medium text-sky-400">{job.job_number}</td>
      <td className="px-4 py-3 text-slate-200">{job.title}</td>
      <td className="px-4 py-3 text-slate-400">{job.customer?.full_name ?? "—"}</td>
      <td className="px-4 py-3 text-slate-400">{job.postcode ?? "—"}</td>
      <td className="px-4 py-3 text-slate-400">{formatDateTime(job.scheduled_start)}</td>
      <td className="px-4 py-3">
        <Badge className={statusColor(job.status)}>{job.status.replace(/_/g, " ")}</Badge>
      </td>
      <td className="px-4 py-3 text-emerald-400">{formatCurrency(job.revenue)}</td>
      <td className="px-4 py-3 text-slate-400">{job.subcontractor?.full_name ?? "Unassigned"}</td>
    </tr>
  );
}
