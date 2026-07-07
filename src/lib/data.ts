import { createServiceClient } from "@/lib/supabase/server";
import type { Customer, Job, Lead, Quote, Subcontractor } from "@/types/database";

const DEFAULT_ORG = "a0000000-0000-4000-8000-000000000001";

export async function getOrgId(): Promise<string> {
  const { getOrganisationId } = await import("@/lib/supabase/server");
  return (await getOrganisationId()) ?? DEFAULT_ORG;
}

async function getClient() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return null;
  }
  return createServiceClient();
}

export async function getLeads(): Promise<Lead[]> {
  const supabase = await getClient();
  if (!supabase) return [];
  const orgId = await getOrgId();
  const { data } = await supabase
    .from("leads")
    .select("*")
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Lead[];
}

export async function getLead(id: string): Promise<Lead | null> {
  const supabase = await getClient();
  if (!supabase) return null;
  const { data } = await supabase.from("leads").select("*").eq("id", id).single();
  return data as Lead | null;
}

export async function getCustomers(): Promise<Customer[]> {
  const supabase = await getClient();
  if (!supabase) return [];
  const orgId = await getOrgId();
  const { data } = await supabase
    .from("customers")
    .select("*")
    .eq("organisation_id", orgId)
    .order("full_name");
  return (data ?? []) as Customer[];
}

export async function getQuotes(): Promise<Quote[]> {
  const supabase = await getClient();
  if (!supabase) return [];
  const orgId = await getOrgId();
  const { data } = await supabase
    .from("quotes")
    .select("*, customer:customers(*), lead:leads(*)")
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false });
  return (data ?? []) as Quote[];
}

export async function getJobs(): Promise<Job[]> {
  const supabase = await getClient();
  if (!supabase) return [];
  const orgId = await getOrgId();
  const { data } = await supabase
    .from("jobs")
    .select("*, customer:customers(*), subcontractor:subcontractors(*)")
    .eq("organisation_id", orgId)
    .order("scheduled_start", { ascending: true });
  return (data ?? []) as Job[];
}

export async function getSubcontractors(): Promise<Subcontractor[]> {
  const supabase = await getClient();
  if (!supabase) return [];
  const orgId = await getOrgId();
  const { data } = await supabase
    .from("subcontractors")
    .select("*")
    .eq("organisation_id", orgId)
    .eq("is_active", true)
    .order("full_name");
  return (data ?? []) as Subcontractor[];
}
