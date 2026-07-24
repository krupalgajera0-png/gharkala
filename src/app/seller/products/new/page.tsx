import { requireSeller } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import ProductForm from "@/components/ProductForm";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireSeller();
  const db = createAdminClient();
  const { data: categories } = await db
    .from("categories")
    .select("*")
    .eq("active", true)
    .order("sort_order");

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-xl font-bold text-stone-900">Add a product</h1>
      <p className="mt-1 text-sm text-stone-500">
        Your product goes live after Admin approval.
      </p>
      <div className="mt-6">
        <ProductForm categories={(categories as Category[]) ?? []} />
      </div>
    </div>
  );
}
