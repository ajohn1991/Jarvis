import { google } from "googleapis";
import { getAuthenticatedGoogleClient } from "@/lib/integrations/google/oauth";
import { createServiceClient } from "@/lib/supabase/server";
import { serviceLabel } from "@/lib/utils";
import type { Job } from "@/types/database";

export async function createCalendarEventForJob(
  organisationId: string,
  job: Job & { customer?: { full_name: string } | null }
) {
  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (!auth) return null;

  const calendar = google.calendar({ version: "v3", auth });
  const calendarId =
    (await getCalendarId(organisationId)) ?? "primary";

  const customerName = job.customer?.full_name ?? "Customer";

  const { data } = await calendar.events.insert({
    calendarId,
    requestBody: {
      summary: `${job.title} — ${customerName}`,
      description: [
        `Job: ${job.job_number}`,
        `Service: ${serviceLabel(job.service_type)}`,
        `Address: ${[job.address_line1, job.city, job.postcode].filter(Boolean).join(", ")}`,
        job.internal_notes ? `Notes: ${job.internal_notes}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      location: [job.address_line1, job.postcode].filter(Boolean).join(", "),
      start: {
        dateTime: job.scheduled_start,
        timeZone: "Europe/London",
      },
      end: {
        dateTime: job.scheduled_end,
        timeZone: "Europe/London",
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: "email", minutes: 24 * 60 },
          { method: "popup", minutes: 60 },
        ],
      },
    },
  });

  if (data.id) {
    const supabase = await createServiceClient();
    await supabase
      .from("jobs")
      .update({
        calendar_event_id: data.id,
        calendar_synced_at: new Date().toISOString(),
      })
      .eq("id", job.id);
  }

  return data;
}

export async function updateCalendarEventForJob(
  organisationId: string,
  job: Job
) {
  if (!job.calendar_event_id) {
    return createCalendarEventForJob(organisationId, job);
  }

  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (!auth) return null;

  const calendar = google.calendar({ version: "v3", auth });
  const calendarId = (await getCalendarId(organisationId)) ?? "primary";

  const { data } = await calendar.events.patch({
    calendarId,
    eventId: job.calendar_event_id,
    requestBody: {
      start: { dateTime: job.scheduled_start, timeZone: "Europe/London" },
      end: { dateTime: job.scheduled_end, timeZone: "Europe/London" },
    },
  });

  return data;
}

export async function deleteCalendarEvent(
  organisationId: string,
  eventId: string
) {
  const auth = await getAuthenticatedGoogleClient(organisationId);
  if (!auth) return;

  const calendar = google.calendar({ version: "v3", auth });
  const calendarId = (await getCalendarId(organisationId)) ?? "primary";

  await calendar.events.delete({ calendarId, eventId });
}

async function getCalendarId(organisationId: string): Promise<string | null> {
  const supabase = await createServiceClient();
  const { data } = await supabase
    .from("organisations")
    .select("settings")
    .eq("id", organisationId)
    .single();

  const settings = data?.settings as Record<string, unknown> | undefined;
  return (settings?.google_calendar_id as string) ?? null;
}

export async function syncUnsyncedJobs(organisationId: string) {
  const supabase = await createServiceClient();
  const { data: jobs } = await supabase
    .from("jobs")
    .select("*, customer:customers(full_name)")
    .eq("organisation_id", organisationId)
    .is("calendar_event_id", null)
    .not("status", "in", '("cancelled","no_show")')
    .gte("scheduled_start", new Date().toISOString());

  const results = [];
  for (const job of jobs ?? []) {
    try {
      const event = await createCalendarEventForJob(organisationId, job);
      results.push({ jobId: job.id, eventId: event?.id, success: true });
    } catch (err) {
      results.push({
        jobId: job.id,
        success: false,
        error: err instanceof Error ? err.message : "Failed",
      });
    }
  }
  return results;
}
