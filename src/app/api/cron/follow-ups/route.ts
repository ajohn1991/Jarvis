import { NextResponse } from "next/server";
import {
  processDueAutomations,
  processOverdueFollowUps,
} from "@/lib/automation/engine";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function POST(request: Request) {
  try {
    // Verify cron secret in production
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organisationId = await getOrganisationIdForRequest();

    const [automationResults, overdueResults] = await Promise.all([
      processDueAutomations(organisationId),
      processOverdueFollowUps(organisationId),
    ]);

    return NextResponse.json({
      automations: automationResults,
      overdue_follow_ups: overdueResults,
      processed_at: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Cron failed" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  // Allow GET for manual testing in dev
  return POST(request);
}
