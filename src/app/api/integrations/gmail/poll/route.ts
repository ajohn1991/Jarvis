import { NextResponse } from "next/server";
import { pollInboxForLeads } from "@/lib/integrations/gmail/client";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function POST() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    const results = await pollInboxForLeads(organisationId);

    return NextResponse.json({
      processed: results.length,
      results,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gmail poll failed" },
      { status: 500 }
    );
  }
}
