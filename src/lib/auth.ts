import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { Profile, SellerProfile } from "@/lib/types";

/** Current auth user + profile, or nulls if logged out. */
export async function getSession(): Promise<{
  userId: string | null;
  profile: Profile | null;
}> {
  // No Supabase auth cookies → logged out; skip the auth-server round-trip
  // that would otherwise run on every page render (header included).
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-"));
  if (!hasAuthCookie) return { userId: null, profile: null };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { userId: null, profile: null };

  const db = createAdminClient();
  const { data: profile } = await db
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  return { userId: user.id, profile: (profile as Profile) ?? null };
}

export async function requireUser() {
  const s = await getSession();
  if (!s.userId || !s.profile) redirect("/login");
  return s as { userId: string; profile: Profile };
}

export async function requireAdmin() {
  const s = await requireUser();
  if (!s.profile.is_admin) redirect("/");
  return s;
}

/** Requires an APPROVED seller profile; redirects appropriately otherwise. */
export async function requireSeller() {
  const s = await requireUser();
  const db = createAdminClient();
  const { data: seller } = await db
    .from("seller_profiles")
    .select("*")
    .eq("user_id", s.userId)
    .single();
  if (!seller) redirect("/seller/apply");
  return { ...s, seller: seller as SellerProfile };
}

/** FR-AUTH-05 — admin audit trail */
export async function auditLog(
  adminId: string,
  action: string,
  entity: string,
  entityId?: string,
  details?: Record<string, unknown>
) {
  const db = createAdminClient();
  await db.from("audit_log").insert({
    admin_id: adminId,
    action,
    entity,
    entity_id: entityId ?? null,
    details: details ?? null,
  });
}
