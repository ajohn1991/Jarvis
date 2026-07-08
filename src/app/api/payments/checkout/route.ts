import { NextResponse } from "next/server";
import { z } from "zod";
import { createQuoteCheckout, createSubscriptionCheckout } from "@/lib/integrations/stripe/client";
import { createServiceClient, getOrganisationId } from "@/lib/supabase/server";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

const checkoutSchema = z.object({
  type: z.enum(["quote", "subscription"]),
  quote_id: z.string().uuid().optional(),
  customer_id: z.string().uuid().optional(),
  amount: z.number().optional(),
  plan_name: z.string().optional(),
  service_type: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;
    const supabase = await createServiceClient();

    if (parsed.data.type === "quote" && parsed.data.quote_id) {
      const { data: quote } = await supabase
        .from("quotes")
        .select("*, lead:leads(*), customer:customers(*)")
        .eq("id", parsed.data.quote_id)
        .single();

      if (!quote) {
        return NextResponse.json({ error: "Quote not found" }, { status: 404 });
      }

      const email = quote.customer?.email ?? quote.lead?.email;
      if (!email) {
        return NextResponse.json({ error: "No customer email on quote" }, { status: 400 });
      }

      const session = await createQuoteCheckout(
        orgId,
        quote.id,
        quote.total,
        email,
        `Quote ${quote.quote_number} — Shine Bright Window Cleaning`
      );

      return NextResponse.json({ url: session.url });
    }

    if (parsed.data.type === "subscription" && parsed.data.customer_id) {
      const { data: customer } = await supabase
        .from("customers")
        .select("*")
        .eq("id", parsed.data.customer_id)
        .single();

      if (!customer?.email) {
        return NextResponse.json({ error: "Customer email required" }, { status: 400 });
      }

      const session = await createSubscriptionCheckout(
        orgId,
        customer.id,
        parsed.data.plan_name ?? "Monthly Window Cleaning",
        parsed.data.amount ?? 38,
        parsed.data.service_type ?? "residential_subscription",
        customer.email
      );

      return NextResponse.json({ url: session.url });
    }

    return NextResponse.json({ error: "Invalid checkout request" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Checkout failed" },
      { status: 500 }
    );
  }
}
