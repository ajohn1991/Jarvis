import { createServiceClient } from "@/lib/supabase/server";

export async function createReviewRequest(
  organisationId: string,
  jobId: string,
  customerId: string,
  channel: string = "email"
) {
  const supabase = await createServiceClient();

  const { data: org } = await supabase
    .from("organisations")
    .select("settings")
    .eq("id", organisationId)
    .single();

  const settings = org?.settings as Record<string, string> | undefined;
  const reviewUrl = settings?.google_review_url ?? "https://g.page/r/shine-bright-window-cleaning/review";

  const { data, error } = await supabase
    .from("review_requests")
    .insert({
      organisation_id: organisationId,
      job_id: jobId,
      customer_id: customerId,
      channel,
      status: "pending",
      review_url: reviewUrl,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function markReviewSent(reviewRequestId: string) {
  const supabase = await createServiceClient();
  await supabase
    .from("review_requests")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", reviewRequestId);
}

export async function getReviewUrl(organisationId: string): Promise<string> {
  const supabase = await createServiceClient();
  const { data } = await supabase
    .from("organisations")
    .select("settings")
    .eq("id", organisationId)
    .single();

  const settings = data?.settings as Record<string, string> | undefined;
  return settings?.google_review_url ?? "https://g.page/r/shine-bright-window-cleaning/review";
}
