import { NextResponse } from "next/server";
import { customerSchema } from "@/lib/validations/schemas";
import { createServiceClient, getOrganisationId } from "@/lib/supabase/server";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

export async function GET() {
  try {
    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("organisation_id", orgId)
      .order("full_name");

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = customerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createServiceClient();
    const orgId = (await getOrganisationId()) ?? DEFAULT_ORG;
    const input = parsed.data;

    const { data, error } = await supabase
      .from("customers")
      .insert({
        organisation_id: orgId,
        ...input,
        email: input.email || null,
      })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create customer" },
      { status: 500 }
    );
  }
}
