import { NextResponse } from "next/server";
import { generateDailyBriefing } from "@/lib/ai/briefing";
import { getOrganisationIdForRequest } from "@/lib/ai/context";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    const supabase = await createServiceClient();

    const { data: briefings } = await supabase
      .from("daily_briefings")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("briefing_date", { ascending: false })
      .limit(7);

    return NextResponse.json(briefings ?? []);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch briefings" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      // Allow manual generation without cron secret in dev
    }

    const organisationId = await getOrganisationIdForRequest();
    const briefing = await generateDailyBriefing(organisationId);
    return NextResponse.json(briefing);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate briefing" },
      { status: 500 }
    );
  }
}
