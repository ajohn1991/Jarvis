export type IntegrationProvider = "google";

export interface IntegrationConnection {
  id: string;
  organisation_id: string;
  provider: IntegrationProvider;
  account_email: string | null;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: string | null;
  scopes: string[];
  metadata: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface IntegrationAdapter {
  provider: IntegrationProvider;
  connect(organisationId: string): Promise<string>;
  disconnect(organisationId: string): Promise<void>;
  isConnected(organisationId: string): Promise<boolean>;
}

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/userinfo.email",
];
