import { NextResponse } from "next/server";
import { parseInboundMessage } from "@/lib/integrations/twilio/client";
import { createServiceClient } from "@/lib/supabase/server";
import { recommendNextAction, urgencyScore } from "@/lib/utils";
import { estimateLeadValue } from "@/lib/quotes/calculator";
import { scheduleAutomation } from "@/lib/automation/scheduler";
import type { ServiceType, LeadSource } from "@/types/database";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const body = (formData.get("Body") as string) ?? "";
    const from = (formData.get("From") as string) ?? "";
    const messageSid = (formData.get("MessageSid") as string) ?? "";

    if (!body || !from) {
      return NextResponse.json({ error: "Invalid webhook" }, { status: 400 });
    }

    const supabase = await createServiceClient();
    const parsed = parseInboundMessage(body, from);

    const serviceType = parsed.service_type as ServiceType;
    const source = parsed.source as LeadSource;
    const score = Math.min(100, Math.round(urgencyScore(parsed.urgency) * 0.4 + 30));

    const { data: lead, error } = await supabase
      .from("leads")
      .insert({
        organisation_id: DEFAULT_ORG,
        full_name: `SMS: ${parsed.phone}`,
        phone: parsed.phone,
        source,
        status: "new",
        service_type: serviceType,
        urgency: parsed.urgency,
        score,
        message: parsed.message,
        estimated_value: estimateLeadValue(serviceType),
        next_action: recommendNextAction(serviceType, parsed.urgency, source),
        follow_up_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        metadata: { twilio_sid: messageSid, from },
      })
      .select()
      .single();

    if (error) throw error;

    await supabase.from("messages").insert({
      organisation_id: DEFAULT_ORG,
      lead_id: lead.id,
      channel: source === "whatsapp" ? "whatsapp" : "sms",
      direction: "inbound",
      body: parsed.message,
      status: "received",
      external_id: messageSid,
      sent_at: new Date().toISOString(),
      metadata: { from: parsed.phone },
    });

    await scheduleAutomation(DEFAULT_ORG, "lead_created", "lead", lead.id);

    // Twilio expects TwiML or empty 200
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      { headers: { "Content-Type": "text/xml" } }
    );
  } catch (error) {
    console.error("Twilio webhook error:", error);
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      { headers: { "Content-Type": "text/xml" } }
    );
  }
}
