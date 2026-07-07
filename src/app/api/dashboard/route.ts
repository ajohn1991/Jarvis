import { NextResponse } from "next/server";
import { fetchBusinessContext, getOrganisationIdForRequest } from "@/lib/ai/context";

export async function GET() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    const context = await fetchBusinessContext(organisationId);
    return NextResponse.json(context);
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
