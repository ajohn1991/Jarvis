import { NextResponse } from "next/server";
import { generateDailyBriefing } from "@/lib/ai/briefing";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organisationId = await getOrganisationIdForRequest();
    const briefing = await generateDailyBriefing(organisationId);

    return NextResponse.json({
      briefing,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Briefing cron failed" },
      { status: 500 }
    );
  }
}
