import { NextResponse } from "next/server";
import { fetchAnalytics } from "@/lib/analytics/metrics";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function GET() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    const analytics = await fetchAnalytics(organisationId);
    return NextResponse.json(analytics);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
