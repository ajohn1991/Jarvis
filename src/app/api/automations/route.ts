import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function GET() {
  try {
    const supabase = await createServiceClient();
    const organisationId = await getOrganisationIdForRequest();

    const [rules, scheduled, logs] = await Promise.all([
      supabase
        .from("automation_rules")
        .select("*")
        .eq("organisation_id", organisationId)
        .order("name"),
      supabase
        .from("scheduled_automations")
        .select("*, rule:automation_rules(name, key)")
        .eq("organisation_id", organisationId)
        .eq("status", "pending")
        .order("scheduled_for")
        .limit(20),
      supabase
        .from("automation_logs")
        .select("*")
        .eq("organisation_id", organisationId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    return NextResponse.json({
      rules: rules.data ?? [],
      scheduled: scheduled.data ?? [],
      logs: logs.data ?? [],
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch automations" },
      { status: 500 }
    );
  }
}
