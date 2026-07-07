import { google } from "googleapis";
import { GOOGLE_SCOPES } from "@/lib/integrations/types";
import { createServiceClient } from "@/lib/supabase/server";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${APP_URL}/api/integrations/google/callback`
  );
}

export function getAuthUrl(state: string) {
  const client = getOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: GOOGLE_SCOPES,
    state,
  });
}

export async function exchangeCode(code: string) {
  const client = getOAuth2Client();
  const { tokens } = await client.getToken(code);
  return tokens;
}

export async function getGoogleConnection(organisationId: string) {
  const supabase = await createServiceClient();
  const { data } = await supabase
    .from("integration_connections")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("provider", "google")
    .eq("is_active", true)
    .single();
  return data;
}

export async function saveGoogleConnection(
  organisationId: string,
  tokens: {
    access_token?: string | null;
    refresh_token?: string | null;
    expiry_date?: number | null;
  },
  accountEmail?: string
) {
  const supabase = await createServiceClient();

  const { data, error } = await supabase
    .from("integration_connections")
    .upsert(
      {
        organisation_id: organisationId,
        provider: "google",
        account_email: accountEmail ?? null,
        access_token: tokens.access_token!,
        refresh_token: tokens.refresh_token ?? null,
        token_expires_at: tokens.expiry_date
          ? new Date(tokens.expiry_date).toISOString()
          : null,
        scopes: GOOGLE_SCOPES,
        is_active: true,
        metadata: { connected_at: new Date().toISOString() },
      },
      { onConflict: "organisation_id,provider" }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getAuthenticatedGoogleClient(organisationId: string) {
  const connection = await getGoogleConnection(organisationId);
  if (!connection) return null;

  const client = getOAuth2Client();
  client.setCredentials({
    access_token: connection.access_token,
    refresh_token: connection.refresh_token,
    expiry_date: connection.token_expires_at
      ? new Date(connection.token_expires_at).getTime()
      : undefined,
  });

  // Refresh token if expired
  if (
    connection.token_expires_at &&
    new Date(connection.token_expires_at) < new Date()
  ) {
    const { credentials } = await client.refreshAccessToken();
    await saveGoogleConnection(organisationId, credentials, connection.account_email ?? undefined);
    client.setCredentials(credentials);
  }

  return client;
}

export async function disconnectGoogle(organisationId: string) {
  const supabase = await createServiceClient();
  await supabase
    .from("integration_connections")
    .update({ is_active: false })
    .eq("organisation_id", organisationId)
    .eq("provider", "google");
}
