import { NextResponse } from "next/server";
import { jobSchema } from "@/lib/validations/schemas";
import { createServiceClient, getOrganisationId } from "@/lib/supabase/server";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

async function generateJobNumber(
  supabase: Awaited<ReturnType<typeof createServiceClient>>,
  orgId: string
) {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("organisation_id", orgId);

  return `JOB-${year}-${String((count ?? 0) + 1).padStart(4, "0")}`;
}

export async function GET() {
  try {
    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;

    const { data, error } = await supabase
      .from("jobs")
      .select("*, customer:customers(*), subcontractor:subcontractors(*)")
      .eq("organisation_id", orgId)
      .order("scheduled_start", { ascending: true });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch jobs" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = jobSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;
    const input = parsed.data;

    // Conflict check: same subcontractor overlapping times
    if (input.subcontractor_id) {
      const { data: conflicts } = await supabase
        .from("jobs")
        .select("id")
        .eq("organisation_id", orgId)
        .eq("subcontractor_id", input.subcontractor_id)
        .not("status", "in", '("cancelled","no_show")')
        .lt("scheduled_start", input.scheduled_end)
        .gt("scheduled_end", input.scheduled_start);

      if (conflicts && conflicts.length > 0) {
        return NextResponse.json(
          { error: "Subcontractor has a conflicting job at this time" },
          { status: 409 }
        );
      }
    }

    let subcontractor_payout = 0;
    if (input.subcontractor_id && input.revenue > 0) {
      const { data: sub } = await supabase
        .from("subcontractors")
        .select("payout_percentage")
        .eq("id", input.subcontractor_id)
        .single();

      if (sub) {
        subcontractor_payout =
          Math.round(input.revenue * (sub.payout_percentage / 100) * 100) / 100;
      }
    }

    const jobNumber = await generateJobNumber(supabase, orgId);

    const { data, error } = await supabase
      .from("jobs")
      .insert({
        organisation_id: orgId,
        customer_id: input.customer_id,
        quote_id: input.quote_id ?? null,
        lead_id: input.lead_id ?? null,
        subcontractor_id: input.subcontractor_id ?? null,
        job_number: jobNumber,
        status: "scheduled",
        service_type: input.service_type,
        title: input.title,
        description: input.description ?? null,
        address_line1: input.address_line1 ?? null,
        city: input.city ?? null,
        postcode: input.postcode ?? null,
        scheduled_start: new Date(input.scheduled_start).toISOString(),
        scheduled_end: new Date(input.scheduled_end).toISOString(),
        revenue: input.revenue,
        subcontractor_payout,
        customer_notes: input.customer_notes ?? null,
        internal_notes: input.internal_notes ?? null,
      })
      .select("*, customer:customers(full_name)")
      .single();

    if (error) throw error;

    // Sync to Google Calendar if connected
    try {
      const { createCalendarEventForJob } = await import("@/lib/integrations/calendar/sync");
      await createCalendarEventForJob(orgId, data);
    } catch {
      // Non-blocking if Google not connected
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create job" },
      { status: 500 }
    );
  }
}
