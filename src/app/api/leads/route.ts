import { NextResponse } from "next/server";
import { leadSchema } from "@/lib/validations/schemas";
import {
  urgencyScore,
  recommendNextAction,
} from "@/lib/utils";
import { estimateLeadValue } from "@/lib/quotes/calculator";
import { createServiceClient, getOrganisationId } from "@/lib/supabase/server";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

export async function GET() {
  try {
    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;

    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("organisation_id", orgId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch leads" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = leadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;
    const input = parsed.data;

    const score = Math.min(
      100,
      Math.round(
        urgencyScore(input.urgency) * 0.4 +
          (input.source === "google_ads" || input.source === "website" ? 30 : 15) +
          (input.service_type === "commercial" ? 20 : 10)
      )
    );

    const estimated_value =
      input.estimated_value ??
      estimateLeadValue(input.service_type, input.property_type ?? "house");

    const next_action = recommendNextAction(
      input.service_type,
      input.urgency,
      input.source
    );

    const follow_up_at = new Date();
    if (input.urgency === "urgent") follow_up_at.setHours(follow_up_at.getHours() + 1);
    else if (input.urgency === "high") follow_up_at.setHours(follow_up_at.getHours() + 4);
    else follow_up_at.setDate(follow_up_at.getDate() + 1);

    const { data, error } = await supabase
      .from("leads")
      .insert({
        organisation_id: orgId,
        full_name: input.full_name,
        email: input.email || null,
        phone: input.phone || null,
        source: input.source,
        service_type: input.service_type,
        urgency: input.urgency,
        property_type: input.property_type ?? "house",
        address_line1: input.address_line1 || null,
        city: input.city || null,
        postcode: input.postcode || null,
        message: input.message || null,
        score,
        estimated_value,
        next_action,
        follow_up_at: follow_up_at.toISOString(),
        status: "new",
      })
      .select()
      .single();

    if (error) throw error;

    // Schedule new lead auto-reply automation
    try {
      const { scheduleAutomation } = await import("@/lib/automation/scheduler");
      await scheduleAutomation(orgId, "lead_created", "lead", data.id);
    } catch {
      // Non-blocking if automation tables not migrated yet
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create lead" },
      { status: 500 }
    );
  }
}
