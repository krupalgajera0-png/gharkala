import { createAdminClient } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import SettingsForm from "@/components/admin/SettingsForm";
import CategoryEditor from "@/components/admin/CategoryEditor";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

// FR-ADM-05 — all business knobs editable without code changes
export default async function AdminSettingsPage() {
  const settings = await getSettings();
  const db = createAdminClient();
  const { data: categories } = await db
    .from("categories")
    .select("*")
    .order("sort_order");

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-stone-900">Settings</h1>
      <SettingsForm settings={settings} />
      <CategoryEditor categories={(categories as Category[]) ?? []} />
    </div>
  );
}
