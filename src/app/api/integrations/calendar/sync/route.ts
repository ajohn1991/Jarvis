import { NextResponse } from "next/server";
import { syncUnsyncedJobs } from "@/lib/integrations/calendar/sync";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function POST() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    const results = await syncUnsyncedJobs(organisationId);
    return NextResponse.json({ synced: results.length, results });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Calendar sync failed" },
      { status: 500 }
    );
  }
}
