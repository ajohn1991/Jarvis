import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient, getOrganisationId } from "@/lib/supabase/server";
import { scheduleAutomation } from "@/lib/automation/scheduler";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

const updateSchema = z.object({
  status: z.enum([
    "draft",
    "pending_approval",
    "sent",
    "accepted",
    "rejected",
    "expired",
  ]),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = updateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;

    const updates: Record<string, unknown> = { status: parsed.data.status };

    if (parsed.data.status === "sent") {
      updates.sent_at = new Date().toISOString();
    }
    if (parsed.data.status === "accepted") {
      updates.accepted_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("quotes")
      .update(updates)
      .eq("id", id)
      .eq("organisation_id", orgId)
      .select()
      .single();

    if (error) throw error;

    if (parsed.data.status === "sent") {
      await scheduleAutomation(orgId, "quote_sent", "quote", id);
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update quote" },
      { status: 500 }
    );
  }
}
