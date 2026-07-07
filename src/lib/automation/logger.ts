import { createServiceClient } from "@/lib/supabase/server";
import { serviceLabel } from "@/lib/utils";

export async function logAutomation(
  organisationId: string,
  automationKey: string,
  options: {
    triggerEntity?: string;
    triggerId?: string;
    status?: string;
    payload?: Record<string, unknown>;
    errorMessage?: string;
  }
) {
  const supabase = await createServiceClient();
  await supabase.from("automation_logs").insert({
    organisation_id: organisationId,
    automation_key: automationKey,
    trigger_entity: options.triggerEntity ?? null,
    trigger_id: options.triggerId ?? null,
    status: options.status ?? "success",
    payload: options.payload ?? {},
    error_message: options.errorMessage ?? null,
  });
}
