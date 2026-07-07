import type { gmail_v1 } from "googleapis";
import type { ServiceType, Urgency } from "@/types/database";

interface ParsedEmailLead {
  full_name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string | null;
  service_type: ServiceType | null;
  urgency: Urgency;
}

function getHeader(
  headers: gmail_v1.Schema$MessagePartHeader[] | undefined,
  name: string
): string | null {
  const h = headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase());
  return h?.value ?? null;
}

function decodeBody(payload: gmail_v1.Schema$MessagePart | undefined): string {
  if (!payload) return "";

  if (payload.body?.data) {
    return Buffer.from(payload.body.data, "base64").toString("utf-8");
  }

  if (payload.parts) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        return Buffer.from(part.body.data, "base64").toString("utf-8");
      }
    }
    for (const part of payload.parts) {
      const text = decodeBody(part);
      if (text) return text;
    }
  }

  return "";
}

function detectService(text: string): ServiceType | null {
  const lower = text.toLowerCase();
  if (lower.includes("gutter")) return "gutter_cleaning";
  if (lower.includes("pressure wash") || lower.includes("driveway") || lower.includes("patio"))
    return "pressure_washing";
  if (lower.includes("roof")) return "roof_cleaning";
  if (lower.includes("commercial") || lower.includes("office") || lower.includes("shop"))
    return "commercial";
  if (lower.includes("subscription") || lower.includes("monthly") || lower.includes("regular"))
    return "residential_subscription";
  if (lower.includes("window")) return "window_cleaning";
  return null;
}

function detectUrgency(text: string): Urgency {
  const lower = text.toLowerCase();
  if (lower.includes("urgent") || lower.includes("asap") || lower.includes("emergency"))
    return "urgent";
  if (lower.includes("soon") || lower.includes("this week")) return "high";
  if (lower.includes("no rush") || lower.includes("whenever")) return "low";
  return "medium";
}

function extractPhone(text: string): string | null {
  const match = text.match(/(?:\+44|0)\s?\d[\d\s]{8,12}\d/);
  return match ? match[0].replace(/\s/g, "") : null;
}

function extractName(from: string): string {
  const match = from.match(/^([^<]+)</);
  if (match) return match[1].trim().replace(/"/g, "");
  const emailMatch = from.match(/^([^@]+)@/);
  if (emailMatch) {
    return emailMatch[1]
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return from;
}

function extractEmail(from: string): string | null {
  const match = from.match(/<([^>]+)>/);
  return match ? match[1] : from.includes("@") ? from : null;
}

export function parseEmailToLead(
  message: gmail_v1.Schema$Message
): ParsedEmailLead | null {
  const headers = message.payload?.headers;
  const from = getHeader(headers, "From");
  const subject = getHeader(headers, "Subject");

  if (!from) return null;

  const body = decodeBody(message.payload);
  const combined = `${subject ?? ""} ${body}`;

  // Skip automated/no-reply emails
  if (from.includes("noreply") || from.includes("no-reply")) return null;

  return {
    full_name: extractName(from),
    email: extractEmail(from),
    phone: extractPhone(combined),
    subject,
    message: body.slice(0, 2000) || subject,
    service_type: detectService(combined),
    urgency: detectUrgency(combined),
  };
}
