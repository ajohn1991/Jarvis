import { NextResponse } from "next/server";
import { quoteInputSchema } from "@/lib/validations/schemas";
import { calculateQuote } from "@/lib/quotes/calculator";
import { createServiceClient, getOrganisationId } from "@/lib/supabase/server";
import { addDays, format } from "date-fns";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

async function generateQuoteNumber(supabase: Awaited<ReturnType<typeof createServiceClient>>, orgId: string) {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("quotes")
    .select("*", { count: "exact", head: true })
    .eq("organisation_id", orgId);

  return `SB-${year}-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

export async function GET() {
  try {
    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;

    const { data, error } = await supabase
      .from("quotes")
      .select("*, customer:customers(*), lead:leads(*)")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch quotes" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = quoteInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;
    const input = parsed.data;
    const calculation = calculateQuote(input);
    const quoteNumber = await generateQuoteNumber(supabase, orgId);

    const { data: quote, error: quoteError } = await supabase
      .from("quotes")
      .insert({
        organisation_id: orgId,
        lead_id: input.lead_id ?? null,
        customer_id: input.customer_id ?? null,
        quote_number: quoteNumber,
        status: "draft",
        service_type: input.service_type,
        frequency: input.frequency,
        property_type: input.property_type,
        access_difficulty: input.access_difficulty,
        subtotal: calculation.subtotal,
        vat_rate: calculation.vat_rate,
        vat_amount: calculation.vat_amount,
        total: calculation.total,
        notes: input.notes ?? null,
        valid_until: format(addDays(new Date(), 14), "yyyy-MM-dd"),
        pricing_breakdown: calculation.breakdown,
      })
      .select()
      .single();

    if (quoteError) throw quoteError;

    const lineItems = calculation.lineItems.map((item, i) => ({
      quote_id: quote.id,
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total: item.total,
      sort_order: i,
    }));

    const { error: itemsError } = await supabase
      .from("quote_line_items")
      .insert(lineItems);

    if (itemsError) throw itemsError;

    // Update linked lead status
    if (input.lead_id) {
      await supabase
        .from("leads")
        .update({ status: "quoted" })
        .eq("id", input.lead_id);
    }

    return NextResponse.json(quote, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create quote" },
      { status: 500 }
    );
  }
}
