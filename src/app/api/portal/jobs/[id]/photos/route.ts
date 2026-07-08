import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, getSubcontractorForProfile } from "@/lib/auth/rbac";
import { createServiceClient } from "@/lib/supabase/server";

const uploadSchema = z.object({
  photo_type: z.enum(["before", "after", "issue"]).default("after"),
  caption: z.string().optional(),
  image_data: z.string(), // base64 data URL
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: jobId } = await params;
    const user = await requireAuth();
    const supabase = await createClient();
    const serviceClient = await createServiceClient();
    const subcontractor = await getSubcontractorForProfile(user.id);

    if (!subcontractor) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Verify job belongs to subcontractor
    const { data: job } = await supabase
      .from("jobs")
      .select("id, organisation_id, job_number")
      .eq("id", jobId)
      .eq("subcontractor_id", subcontractor.id)
      .single();

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = uploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    // Parse base64 image
    const matches = parsed.data.image_data.match(/^data:(.+);base64,(.+)$/);
    if (!matches) {
      return NextResponse.json({ error: "Invalid image data" }, { status: 400 });
    }

    const mimeType = matches[1];
    const buffer = Buffer.from(matches[2], "base64");
    const ext = mimeType.split("/")[1] ?? "jpg";
    const path = `${job.organisation_id}/${jobId}/${parsed.data.photo_type}-${Date.now()}.${ext}`;

    const { error: uploadError } = await serviceClient.storage
      .from("job-photos")
      .upload(path, buffer, { contentType: mimeType, upsert: false });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const { data: publicUrl } = serviceClient.storage
      .from("job-photos")
      .getPublicUrl(path);

    const { data: photo, error } = await serviceClient
      .from("job_photos")
      .insert({
        job_id: jobId,
        organisation_id: job.organisation_id,
        uploaded_by: user.id,
        photo_type: parsed.data.photo_type,
        storage_path: path,
        public_url: publicUrl.publicUrl,
        caption: parsed.data.caption ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(photo, { status: 201 });
  } catch (error) {
    const status = error instanceof Error && "status" in error ? (error as { status: number }).status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status }
    );
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: jobId } = await params;
    const user = await requireAuth();
    const supabase = await createClient();
    const subcontractor = await getSubcontractorForProfile(user.id);

    if (!subcontractor) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    const { data: photos } = await supabase
      .from("job_photos")
      .select("*")
      .eq("job_id", jobId)
      .order("created_at", { ascending: false });

    return NextResponse.json(photos ?? []);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch photos" },
      { status: 500 }
    );
  }
}
