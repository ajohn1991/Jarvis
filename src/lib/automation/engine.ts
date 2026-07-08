import { createServiceClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/integrations/gmail/client";
import { sendSMS, sendWhatsApp } from "@/lib/integrations/twilio/client";
import { logAutomation } from "@/lib/automation/logger";
import { createReviewRequest, getReviewUrl } from "@/lib/reviews/manager";
import { serviceLabel } from "@/lib/utils";

interface TemplateContext {
  full_name?: string;
  email?: string;
  phone?: string;
  service_type?: string;
  quote_number?: string;
  total?: string;
  job_number?: string;
  review_url?: string;
  [key: string]: string | undefined;
}

function renderTemplate(template: string, context: TemplateContext): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    return context[key] ?? `{{${key}}}`;
  });
}

async function buildContext(
  entityType: string,
  entityId: string,
  organisationId: string
): Promise<TemplateContext> {
  const supabase = await createServiceClient();
  const reviewUrl = await getReviewUrl(organisationId);

  if (entityType === "lead") {
    const { data } = await supabase.from("leads").select("*").eq("id", entityId).single();
    if (!data) throw new Error("Lead not found");
    return {
      full_name: data.full_name,
      email: data.email ?? "",
      phone: data.phone ?? "",
      service_type: serviceLabel(data.service_type),
      review_url: reviewUrl,
    };
  }

  if (entityType === "quote") {
    const { data } = await supabase
      .from("quotes")
      .select("*, lead:leads(*), customer:customers(*)")
      .eq("id", entityId)
      .single();
    if (!data) throw new Error("Quote not found");
    const recipient = data.customer?.email ?? data.lead?.email ?? "";
    const phone = data.customer?.phone ?? data.lead?.phone ?? "";
    const name = data.customer?.full_name ?? data.lead?.full_name ?? "there";
    return {
      full_name: name,
      email: recipient,
      phone,
      service_type: serviceLabel(data.service_type),
      quote_number: data.quote_number,
      total: data.total.toFixed(2),
      review_url: reviewUrl,
    };
  }

  if (entityType === "job") {
    const { data } = await supabase
      .from("jobs")
      .select("*, customer:customers(*)")
      .eq("id", entityId)
      .single();
    if (!data) throw new Error("Job not found");

    // Create review request record
    if (data.customer_id) {
      await createReviewRequest(organisationId, entityId, data.customer_id);
    }

    return {
      full_name: data.customer?.full_name ?? "there",
      email: data.customer?.email ?? "",
      phone: data.customer?.phone ?? "",
      service_type: serviceLabel(data.service_type),
      job_number: data.job_number,
      review_url: reviewUrl,
    };
  }

  if (entityType === "customer") {
    const { data } = await supabase.from("customers").select("*").eq("id", entityId).single();
    if (!data) throw new Error("Customer not found");
    return {
      full_name: data.full_name,
      email: data.email ?? "",
      phone: data.phone ?? "",
      review_url: reviewUrl,
    };
  }

  throw new Error(`Unknown entity type: ${entityType}`);
}

async function sendMessage(
  organisationId: string,
  channel: string,
  context: TemplateContext,
  subject: string,
  body: string
): Promise<boolean> {
  if (channel === "sms" && context.phone) {
    await sendSMS(context.phone, body);
    return true;
  }
  if (channel === "whatsapp" && context.phone) {
    await sendWhatsApp(context.phone, body);
    return true;
  }
  if (channel === "email" && context.email) {
    await sendEmail(organisationId, context.email, subject, body);
    return true;
  }
  return false;
}

export async function processDueAutomations(organisationId?: string) {
  const supabase = await createServiceClient();
  const now = new Date().toISOString();

  let query = supabase
    .from("scheduled_automations")
    .select("*, rule:automation_rules(*)")
    .eq("status", "pending")
    .lte("scheduled_for", now)
    .limit(50);

  if (organisationId) {
    query = query.eq("organisation_id", organisationId);
  }

  const { data: due, error } = await query;
  if (error) throw error;

  const results = [];

  for (const item of due ?? []) {
    const rule = item.rule as {
      key: string;
      channel: string;
      subject_template: string | null;
      body_template: string;
    } | null;

    if (!rule) {
      await supabase
        .from("scheduled_automations")
        .update({ status: "failed", error_message: "Rule not found" })
        .eq("id", item.id);
      continue;
    }

    await supabase
      .from("scheduled_automations")
      .update({ status: "processing" })
      .eq("id", item.id);

    try {
      const context = await buildContext(
        item.entity_type,
        item.entity_id,
        item.organisation_id
      );

      const subject = renderTemplate(
        rule.subject_template ?? "Message from Shine Bright",
        context
      );
      const body = renderTemplate(rule.body_template, context);

      const hasRecipient =
        (rule.channel === "email" && context.email) ||
        ((rule.channel === "sms" || rule.channel === "whatsapp") && context.phone);

      if (!hasRecipient) {
        throw new Error(`No recipient for channel: ${rule.channel}`);
      }

      let sent = false;
      try {
        sent = await sendMessage(item.organisation_id, rule.channel, context, subject, body);
      } catch {
        // Fall back to draft message
      }

      await supabase.from("messages").insert({
        organisation_id: item.organisation_id,
        channel: rule.channel,
        direction: "outbound",
        subject: rule.channel === "email" ? subject : null,
        body,
        status: sent ? "sent" : "draft",
        sent_at: sent ? new Date().toISOString() : null,
        metadata: {
          automation_key: rule.key,
          entity_type: item.entity_type,
          entity_id: item.entity_id,
          to: context.email || context.phone,
        },
      });

      await supabase
        .from("scheduled_automations")
        .update({ status: "completed", processed_at: new Date().toISOString() })
        .eq("id", item.id);

      await logAutomation(item.organisation_id, rule.key, {
        triggerEntity: item.entity_type,
        triggerId: item.entity_id,
        status: sent ? "success" : "draft_saved",
        payload: { channel: rule.channel, to: context.email || context.phone },
      });

      results.push({ id: item.id, status: "completed", sent, channel: rule.channel });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Processing failed";
      await supabase
        .from("scheduled_automations")
        .update({
          status: "failed",
          error_message: message,
          processed_at: new Date().toISOString(),
        })
        .eq("id", item.id);

      await logAutomation(item.organisation_id, rule.key, {
        triggerEntity: item.entity_type,
        triggerId: item.entity_id,
        status: "failed",
        errorMessage: message,
      });

      results.push({ id: item.id, status: "failed", error: message });
    }
  }

  return results;
}

export async function processOverdueFollowUps(organisationId: string) {
  const supabase = await createServiceClient();
  const now = new Date().toISOString();

  const { data: overdueLeads } = await supabase
    .from("leads")
    .select("id")
    .eq("organisation_id", organisationId)
    .lt("follow_up_at", now)
    .not("status", "in", '("won","lost")');

  const results = [];
  for (const lead of overdueLeads ?? []) {
    const { data: existing } = await supabase
      .from("scheduled_automations")
      .select("id")
      .eq("entity_type", "lead")
      .eq("entity_id", lead.id)
      .eq("status", "pending")
      .limit(1);

    if (!existing?.length) {
      const { scheduleAutomation } = await import("@/lib/automation/scheduler");
      await scheduleAutomation(organisationId, "lead_created", "lead", lead.id, {
        overdue: true,
      });
      results.push({ leadId: lead.id, scheduled: true });
    }
  }

  return results;
}
