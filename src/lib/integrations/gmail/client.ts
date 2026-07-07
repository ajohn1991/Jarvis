import { google } from "googleapis";
import { getAuthenticatedGoogleClient } from "@/lib/integrations/google/oauth";
import { parseEmailToLead } from "@/lib/integrations/gmail/parser";
import { createServiceClient } from "@/lib/supabase/server";
import { recommendNextAction, urgencyScore } from "@/lib/utils";
import { estimateLeadValue } from "@/lib/quotes/calculator";
import type { ServiceType } from "@/types/database";

export async function fetchRecentEmails(organisationId: string, maxResults = 10) {
  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (!auth) throw new Error("Google not connected");

  const gmail = google.gmail({ version: "v1", auth });
  const list = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: "is:unread in:inbox",
  });

  return list.data.messages ?? [];
}

export async function getEmailMessage(
  organisationId: string,
  messageId: string
) {
  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (!auth) throw new Error("Google not connected");

  const gmail = google.gmail({ version: "v1", auth });
  const { data } = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });
  return data;
}

export async function sendEmail(
  organisationId: string,
  to: string,
  subject: string,
  body: string
) {
  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (!auth) throw new Error("Google not connected");

  const gmail = google.gmail({ version: "v1", auth });
  const raw = Buffer.from(
    `To: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${body}`
  )
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const { data } = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw },
  });

  return data;
}

export async function processInboundEmail(
  organisationId: string,
  messageId: string
) {
  const supabase = await createServiceClient();

  // Dedup check
  const { data: existing } = await supabase
    .from("messages")
    .select("id")
    .eq("organisation_id", organisationId)
    .eq("external_id", messageId)
    .single();

  if (existing) return { skipped: true, reason: "already_processed" };

  const message = await getEmailMessage(organisationId, messageId);
  const parsed = parseEmailToLead(message);

  if (!parsed) return { skipped: true, reason: "unparseable" };

  const serviceType = (parsed.service_type ?? "window_cleaning") as ServiceType;
  const urgency = parsed.urgency ?? "medium";
  const score = Math.min(
    100,
    Math.round(urgencyScore(urgency) * 0.4 + 25)
  );

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .insert({
      organisation_id: organisationId,
      full_name: parsed.full_name,
      email: parsed.email,
      phone: parsed.phone,
      source: "email",
      status: "new",
      service_type: serviceType,
      urgency,
      score,
      message: parsed.message,
      estimated_value: estimateLeadValue(serviceType),
      next_action: recommendNextAction(serviceType, urgency, "email"),
      follow_up_at: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      metadata: { gmail_message_id: messageId },
    })
    .select()
    .single();

  if (leadError) throw leadError;

  await supabase.from("messages").insert({
    organisation_id: organisationId,
    lead_id: lead.id,
    channel: "email",
    direction: "inbound",
    subject: parsed.subject,
    body: parsed.message ?? "",
    status: "received",
    external_id: messageId,
    thread_id: message.threadId ?? null,
    sent_at: new Date().toISOString(),
    metadata: { from: parsed.email },
  });

  // Mark as read in Gmail
  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (auth) {
    const gmail = google.gmail({ version: "v1", auth });
    await gmail.users.messages.modify({
      userId: "me",
      id: messageId,
      requestBody: { removeLabelIds: ["UNREAD"] },
    });
  }

  // Schedule new lead auto-reply
  const { scheduleAutomation } = await import("@/lib/automation/scheduler");
  await scheduleAutomation(organisationId, "lead_created", "lead", lead.id);

  return { lead, created: true };
}

export async function pollInboxForLeads(organisationId: string) {
  const messages = await fetchRecentEmails(organisationId, 20);
  const results = [];

  for (const msg of messages) {
    if (!msg.id) continue;
    try {
      const result = await processInboundEmail(organisationId, msg.id);
      results.push({ messageId: msg.id, ...result });
    } catch (err) {
      results.push({
        messageId: msg.id,
        error: err instanceof Error ? err.message : "Failed",
      });
    }
  }

  return results;
}
