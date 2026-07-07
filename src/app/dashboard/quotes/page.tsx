import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { DataTable, QuoteRow } from "@/components/ui/data-table";
import { getQuotes } from "@/lib/data";

export default async function QuotesPage() {
  const quotes = await getQuotes();

  return (
    <>
      <PageHeader
        title="Quotes"
        description="Generate, review, and track quotes"
        action={
          <Link href="/dashboard/quotes/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Quote
            </Button>
          </Link>
        }
      />

      {quotes.length === 0 ? (
        <p className="text-sm text-slate-500">
          No quotes yet.{" "}
          <Link href="/dashboard/quotes/new" className="text-sky-400 hover:underline">
            Create your first quote
          </Link>
        </p>
      ) : (
        <DataTable
          headers={["Quote #", "Service", "Status", "Total", "Valid Until", "Created"]}
        >
          {quotes.map((q) => (
            <QuoteRow key={q.id} quote={q} />
          ))}
        </DataTable>
      )}
    </>
  );
}
