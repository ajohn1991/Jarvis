import { PageHeader } from "@/components/layout/sidebar";
import { QuoteBuilder } from "@/components/quotes/quote-builder";

export default async function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<{ leadId?: string }>;
}) {
  const { leadId } = await searchParams;

  return (
    <>
      <PageHeader
        title="New Quote"
        description="Rule-based quote generator with manual approval"
      />
      <QuoteBuilder leadId={leadId} />
    </>
  );
}
