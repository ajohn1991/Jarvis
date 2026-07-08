import { addHours } from "date-fns";
import { createServiceClient } from "@/lib/supabase/server";

// Maps trigger events to automation rule keys
const TRIGGER_RULE_MAP: Record<string, string[]> = {
  lead_created: ["new_lead_reply"],
  quote_sent: ["quote_follow_up_2d", "quote_follow_up_sms"],
  job_completed: ["job_review_request", "job_review_sms"],
  customer_inactive: ["lead_inactive_90d"],
};

export async function scheduleAutomation(
  organisationId: string,
  triggerEvent: string,
  entityType: string,
  entityId: string,
  payload: Record<string, unknown> = {}
) {
  const supabase = await createServiceClient();
  const ruleKeys = TRIGGER_RULE_MAP[triggerEvent] ?? [];

  if (ruleKeys.length === 0) return [];

  const { data: rules } = await supabase
    .from("automation_rules")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("is_active", true)
    .in("key", ruleKeys);

  const scheduled = [];

  for (const rule of rules ?? []) {
    const scheduledFor = addHours(new Date(), rule.delay_hours);

    const { data, error } = await supabase
      .from("scheduled_automations")
      .insert({
        organisation_id: organisationId,
        rule_id: rule.id,
        entity_type: entityType,
        entity_id: entityId,
        scheduled_for: scheduledFor.toISOString(),
        status: "pending",
        payload: { ...payload, rule_key: rule.key },
      })
      .select()
      .single();

    if (!error && data) scheduled.push(data);
  }

  return scheduled;
}

export async function cancelAutomationsForEntity(
  entityType: string,
  entityId: string
) {
  const supabase = await createServiceClient();
  await supabase
    .from("scheduled_automations")
    .update({ status: "cancelled" })
    .eq("entity_type", entityType)
    .eq("entity_id", entityId)
    .eq("status", "pending");
}
