import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "GBP"): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "dd MMM yyyy");
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "dd MMM yyyy, HH:mm");
}

export function formatTime(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "HH:mm");
}

export function formatRelative(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function serviceLabel(service: string): string {
  const labels: Record<string, string> = {
    window_cleaning: "Window Cleaning",
    gutter_cleaning: "Gutter Cleaning",
    pressure_washing: "Pressure Washing",
    roof_cleaning: "Roof Cleaning",
    commercial: "Commercial Cleaning",
    residential_subscription: "Residential Subscription",
  };
  return labels[service] ?? service;
}

export function statusColor(status: string): string {
  const colors: Record<string, string> = {
    new: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    contacted: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    quoted: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    won: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    lost: "bg-red-500/20 text-red-300 border-red-500/30",
    nurture: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    draft: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    pending_approval: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    sent: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    accepted: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    rejected: "bg-red-500/20 text-red-300 border-red-500/30",
    scheduled: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    confirmed: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    in_progress: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    completed: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    cancelled: "bg-red-500/20 text-red-300 border-red-500/30",
    urgent: "bg-red-500/20 text-red-300 border-red-500/30",
    high: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    medium: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    low: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  };
  return colors[status] ?? "bg-slate-500/20 text-slate-300 border-slate-500/30";
}

export function urgencyScore(urgency: string): number {
  const scores: Record<string, number> = {
    urgent: 95,
    high: 75,
    medium: 50,
    low: 25,
  };
  return scores[urgency] ?? 50;
}

export function recommendNextAction(
  serviceType: string,
  urgency: string,
  source: string
): string {
  if (urgency === "urgent") {
    return "Priority callback within 1 hour";
  }
  if (source === "google_ads" || source === "website") {
    return "Respond within 2 hours — paid/organic lead";
  }
  if (serviceType === "commercial") {
    return "Prepare commercial proposal and schedule site visit";
  }
  if (urgency === "high") {
    return "Call today and draft quote";
  }
  return "Send introductory message and draft quote";
}
