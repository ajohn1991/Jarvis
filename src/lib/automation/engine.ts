import { createServiceClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/integrations/gmail/client";
import { logAutomation } from "@/lib/automation/logger";
import { serviceLabel } from "@/lib/utils";

interface TemplateContext {
  full_name?: string;
  email?: string;
  service_type?: string;
  quote_number?: string;
  total?: string;
  job_number?: string;
  [key: string]: string | undefined;
}

function renderTemplate(template: string, context: TemplateContext): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    return context[key] ?? `{{${key}}}`;
  });
}

async function buildContext(
  entityType: string,
  entityId: string
): Promise<TemplateContext & { email: string }> {
  const supabase = await createServiceClient();

  if (entityType === "lead") {
    const { data } = await supabase.from("leads").select("*").eq("id", entityId).single();
    if (!data) throw new Error("Lead not found");
    return {
      full_name: data.full_name,
      email: data.email ?? "",
      service_type: serviceLabel(data.service_type),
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
    const name = data.customer?.full_name ?? data.lead?.full_name ?? "there";
    return {
      full_name: name,
      email: recipient,
      service_type: serviceLabel(data.service_type),
      quote_number: data.quote_number,
      total: data.total.toFixed(2),
    };
  }

  if (entityType === "job") {
    const { data } = await supabase
      .from("jobs")
      .select("*, customer:customers(*)")
      .eq("id", entityId)
      .single();
    if (!data) throw new Error("Job not found");
    return {
      full_name: data.customer?.full_name ?? "there",
      email: data.customer?.email ?? "",
      service_type: serviceLabel(data.service_type),
      job_number: data.job_number,
    };
  }

  if (entityType === "customer") {
    const { data } = await supabase.from("customers").select("*").eq("id", entityId).single();
    if (!data) throw new Error("Customer not found");
    return {
      full_name: data.full_name,
      email: data.email ?? "",
    };
  }

  throw new Error(`Unknown entity type: ${entityType}`);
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
      const context = await buildContext(item.entity_type, item.entity_id);

      if (!context.email) {
        throw new Error("No recipient email");
      }

      const subject = renderTemplate(
        rule.subject_template ?? "Message from Shine Bright",
        context
      );
      const body = renderTemplate(rule.body_template, context);

      // Try Gmail send; fall back to draft message
      let sent = false;
      try {
        await sendEmail(item.organisation_id, context.email, subject, body);
        sent = true;
      } catch {
        await supabase.from("messages").insert({
          organisation_id: item.organisation_id,
          channel: rule.channel,
          direction: "outbound",
          subject,
          body,
          status: "draft",
          metadata: {
            automation_key: rule.key,
            entity_type: item.entity_type,
            entity_id: item.entity_id,
          },
        });
      }

      await supabase.from("messages").insert({
        organisation_id: item.organisation_id,
        channel: rule.channel,
        direction: "outbound",
        subject,
        body,
        status: sent ? "sent" : "draft",
        sent_at: sent ? new Date().toISOString() : null,
        metadata: { automation_key: rule.key },
      });

      await supabase
        .from("scheduled_automations")
        .update({ status: "completed", processed_at: new Date().toISOString() })
        .eq("id", item.id);

      await logAutomation(item.organisation_id, rule.key, {
        triggerEntity: item.entity_type,
        triggerId: item.entity_id,
        status: sent ? "success" : "draft_saved",
        payload: { to: context.email, subject },
      });

      results.push({ id: item.id, status: "completed", sent });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Processing failed";
      await supabase
        .from("scheduled_automations")
        .update({ status: "failed", error_message: message, processed_at: new Date().toISOString() })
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
