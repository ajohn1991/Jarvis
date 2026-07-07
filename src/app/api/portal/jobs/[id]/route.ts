import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, getSubcontractorForProfile } from "@/lib/auth/rbac";
import { scheduleAutomation } from "@/lib/automation/scheduler";

const updateSchema = z.object({
  status: z.enum([
    "confirmed",
    "in_progress",
    "completed",
    "cancelled",
    "no_show",
  ]),
  internal_notes: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await createClient();
    const subcontractor = await getSubcontractorForProfile(user.id);

    if (!subcontractor) {
      return NextResponse.json({ error: "Subcontractor profile not linked" }, { status: 403 });
    }

    const body = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      status: parsed.data.status,
    };

    if (parsed.data.internal_notes) {
      updates.internal_notes = parsed.data.internal_notes;
    }

    if (parsed.data.status === "in_progress") {
      updates.actual_start = new Date().toISOString();
    }

    if (parsed.data.status === "completed") {
      updates.actual_end = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("jobs")
      .update(updates)
      .eq("id", id)
      .eq("subcontractor_id", subcontractor.id)
      .select("*, customer:customers(*)")
      .single();

    if (error) throw error;

    // Update subcontractor stats on completion
    if (parsed.data.status === "completed") {
      await supabase
        .from("subcontractors")
        .update({ jobs_completed: subcontractor.jobs_completed + 1 })
        .eq("id", subcontractor.id);

      await scheduleAutomation(
        subcontractor.organisation_id,
        "job_completed",
        "job",
        id
      );
    }

    if (parsed.data.status === "no_show") {
      await supabase
        .from("subcontractors")
        .update({ jobs_missed: subcontractor.jobs_missed + 1 })
        .eq("id", subcontractor.id);
    }

    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof Error && "status" in error ? (error as { status: number }).status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update job" },
      { status }
    );
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth();
    const supabase = await createClient();
    const subcontractor = await getSubcontractorForProfile(user.id);

    if (!subcontractor) {
      return NextResponse.json({ error: "Subcontractor profile not linked" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("jobs")
      .select("*, customer:customers(full_name, phone, email, address_line1, postcode)")
      .eq("id", id)
      .eq("subcontractor_id", subcontractor.id)
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof Error && "status" in error ? (error as { status: number }).status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch job" },
      { status }
    );
  }
}
