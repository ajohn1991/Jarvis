import Twilio from "twilio";

function getTwilioClient() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("Twilio not configured");
  return Twilio(sid, token);
}

function formatUKPhone(phone: string): string {
  const cleaned = phone.replace(/\s/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("0")) return `+44${cleaned.slice(1)}`;
  return `+44${cleaned}`;
}

export async function sendSMS(to: string, body: string) {
  const client = getTwilioClient();
  const from = process.env.TWILIO_PHONE_NUMBER;
  if (!from) throw new Error("TWILIO_PHONE_NUMBER not configured");

  const message = await client.messages.create({
    body,
    from,
    to: formatUKPhone(to),
  });

  return { sid: message.sid, status: message.status };
}

export async function sendWhatsApp(to: string, body: string) {
  const client = getTwilioClient();
  const from = process.env.TWILIO_WHATSAPP_NUMBER ?? `whatsapp:${process.env.TWILIO_PHONE_NUMBER}`;
  const toFormatted = to.startsWith("whatsapp:") ? to : `whatsapp:${formatUKPhone(to)}`;

  const message = await client.messages.create({
    body,
    from: from.startsWith("whatsapp:") ? from : `whatsapp:${from}`,
    to: toFormatted,
  });

  return { sid: message.sid, status: message.status };
}

export function parseInboundMessage(body: string, from: string) {
  const lower = body.toLowerCase();
  let service_type = "window_cleaning";
  if (lower.includes("gutter")) service_type = "gutter_cleaning";
  else if (lower.includes("pressure") || lower.includes("driveway")) service_type = "pressure_washing";
  else if (lower.includes("roof")) service_type = "roof_cleaning";
  else if (lower.includes("commercial") || lower.includes("office")) service_type = "commercial";

  const urgency =
    lower.includes("urgent") || lower.includes("asap") ? "urgent" :
    lower.includes("soon") ? "high" : "medium";

  return {
    full_name: from.replace(/\D/g, "").slice(-10) || "SMS Lead",
    phone: from.replace("whatsapp:", ""),
    message: body,
    service_type,
    urgency,
    source: from.startsWith("whatsapp:") ? "whatsapp" as const : "phone" as const,
  };
}

export function isTwilioConfigured(): boolean {
  return !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER);
}
