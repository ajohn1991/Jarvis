import { NextResponse } from "next/server";
import { getGoogleConnection, disconnectGoogle } from "@/lib/integrations/google/oauth";
import { getOrganisationIdForRequest } from "@/lib/ai/context";

export async function GET() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    const connection = await getGoogleConnection(organisationId);

    return NextResponse.json({
      connected: !!connection,
      account_email: connection?.account_email ?? null,
      scopes: connection?.scopes ?? [],
      connected_at: connection?.metadata?.connected_at ?? null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to get status" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const organisationId = await getOrganisationIdForRequest();
    await disconnectGoogle(organisationId);
    return NextResponse.json({ disconnected: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to disconnect" },
      { status: 500 }
    );
  }
}
