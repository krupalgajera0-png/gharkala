import { notFound } from "next/navigation";
import { requireSeller } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import ProductForm from "@/components/ProductForm";
import type { Category, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { seller } = await requireSeller();
  const db = createAdminClient();

  const [{ data: product }, { data: categories }] = await Promise.all([
    db.from("products").select("*").eq("id", id).eq("seller_id", seller.id).single(),
    db.from("categories").select("*").eq("active", true).order("sort_order"),
  ]);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-xl font-bold text-stone-900">Edit product</h1>
      <div className="mt-6">
        <ProductForm
          categories={(categories as Category[]) ?? []}
          product={product as Product}
        />
      </div>
    </div>
  );
}
