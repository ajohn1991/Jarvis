import { NextResponse } from "next/server";
import { google } from "googleapis";
import {
  exchangeCode,
  getOAuth2Client,
  saveGoogleConnection,
} from "@/lib/integrations/google/oauth";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    if (error) {
      return NextResponse.redirect(
        `${APP_URL}/dashboard/settings?error=${encodeURIComponent(error)}`
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(`${APP_URL}/dashboard/settings?error=missing_code`);
    }

    const { organisationId } = JSON.parse(
      Buffer.from(state, "base64url").toString()
    );

    const tokens = await exchangeCode(code);

    // Get account email
    const client = getOAuth2Client();
    client.setCredentials(tokens);
    const oauth2 = google.oauth2({ version: "v2", auth: client });
    const { data: userInfo } = await oauth2.userinfo.get();

    await saveGoogleConnection(
      organisationId,
      tokens,
      userInfo.email ?? undefined
    );

    return NextResponse.redirect(
      `${APP_URL}/dashboard/settings?connected=google`
    );
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(
      `${APP_URL}/dashboard/settings?error=oauth_failed`
    );
  }
}
