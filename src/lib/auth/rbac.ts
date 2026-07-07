import type { UserRole } from "@/types/database";
import { createClient, getProfile } from "@/lib/supabase/server";

export class AuthError extends Error {
  constructor(
    message: string,
    public status = 401
  ) {
    super(message);
  }
}

export async function requireAuth() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new AuthError("Unauthorized");
  return user;
}

export async function requireRole(...roles: UserRole[]) {
  const profile = await getProfile();
  if (!profile) throw new AuthError("Profile not found");
  if (!roles.includes(profile.role)) {
    throw new AuthError("Forbidden", 403);
  }
  return profile;
}

export async function getSubcontractorForProfile(profileId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("subcontractors")
    .select("*")
    .eq("profile_id", profileId)
    .single();
  return data;
}

export async function isSubcontractor(): Promise<boolean> {
  const profile = await getProfile();
  return profile?.role === "subcontractor";
}
