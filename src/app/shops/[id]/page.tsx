import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

// FR-TRUST-04: public shop page — shop name, story, photo, rating, products.
// Personal address and phone are NEVER selected here.
export default async function ShopPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = createAdminClient();

  const { data: shop } = await db
    .from("seller_profiles")
    .select("id, shop_name, bio, photo_url, area, rating_avg, rating_count, vacation_mode, status, created_at")
    .eq("id", id)
    .eq("status", "approved")
    .single();

  if (!shop) notFound();

  const { data: products } = await db
    .from("products")
    .select("*, seller_profiles!inner(id, shop_name, area, rating_avg, vacation_mode, status)")
    .eq("seller_id", id)
    .eq("status", "live")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-gradient-to-br from-amber-50 to-rose-50 p-8 text-center">
        {shop.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shop.photo_url}
            alt={shop.shop_name}
            className="h-24 w-24 rounded-full border-4 border-white object-cover shadow"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-amber-200 text-4xl">
            🏠
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{shop.shop_name}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {shop.area}, Surat ·{" "}
            {shop.rating_count > 0
              ? `★ ${Number(shop.rating_avg).toFixed(1)} (${shop.rating_count})`
              : "New shop"}
          </p>
          <span className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            ✓ Verified Homemade Seller
          </span>
        </div>
        {shop.bio && (
          <p className="max-w-xl text-sm leading-relaxed text-stone-600">{shop.bio}</p>
        )}
        {shop.vacation_mode && (
          <p className="rounded-lg bg-orange-100 px-4 py-2 text-sm font-medium text-orange-700">
            This shop is on a short break — products will be back soon!
          </p>
        )}
      </div>

      <h2 className="mt-8 text-lg font-bold text-stone-800">
        Products ({products?.length ?? 0})
      </h2>
      {products && products.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(products as Product[]).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <p className="mt-4 text-stone-500">No live products right now.</p>
      )}
    </div>
  );
}
