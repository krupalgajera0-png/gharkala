import { createAdminClient } from "@/lib/supabase/admin";
import type { Settings } from "@/lib/types";

export async function getSettings(): Promise<Settings> {
  const db = createAdminClient();
  const { data } = await db.from("settings").select("*").eq("id", 1).single();
  if (!data) throw new Error("Settings row missing — run supabase/migrations/0001_init.sql");
  return data as Settings;
}
