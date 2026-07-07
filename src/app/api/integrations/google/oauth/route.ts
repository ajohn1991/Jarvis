import { NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/integrations/google/oauth";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function GET() {
  try {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return NextResponse.json(
        { error: "Google OAuth not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET." },
        { status: 500 }
      );
    }

    const organisationId = await getOrganisationIdForRequest();
    const state = Buffer.from(JSON.stringify({ organisationId })).toString("base64url");
    const url = getAuthUrl(state);

    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "OAuth init failed" },
      { status: 500 }
    );
  }
}
