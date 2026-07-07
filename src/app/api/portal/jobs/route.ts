import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireAuth, getSubcontractorForProfile } from "@/lib/auth/rbac";

export async function GET() {
  try {
    const user = await requireAuth();
    const supabase = await createClient();

    const subcontractor = await getSubcontractorForProfile(user.id);
    if (!subcontractor) {
      return NextResponse.json({ error: "Subcontractor profile not linked" }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("jobs")
      .select("*, customer:customers(full_name, phone, email)")
      .eq("subcontractor_id", subcontractor.id)
      .order("scheduled_start", { ascending: true });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    const status = error instanceof Error && "status" in error ? (error as { status: number }).status : 500;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch jobs" },
      { status }
    );
  }
}
