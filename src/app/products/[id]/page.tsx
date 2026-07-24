import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import AddToCart from "@/components/AddToCart";
import type { Product, Review } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = createAdminClient();

  const { data: product } = await db
    .from("products")
    .select(
      "*, seller_profiles!inner(id, shop_name, area, rating_avg, rating_count, vacation_mode, status), categories(id, name, slug)"
    )
    .eq("id", id)
    .eq("status", "live")
    .single();

  if (!product) notFound();
  const p = product as Product & {
    seller_profiles: {
      id: string;
      shop_name: string;
      area: string;
      rating_avg: number;
      rating_count: number;
      vacation_mode: boolean;
      status: string;
    };
  };

  const sellerUnavailable =
    p.seller_profiles.vacation_mode || p.seller_profiles.status !== "approved";

  const { data: reviews } = await db
    .from("reviews")
    .select("*")
    .eq("product_id", id)
    .eq("status", "visible")
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="grid gap-8 md:grid-cols-2">
        {/* Photos */}
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
            {p.photos?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photos[0]} alt={p.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-6xl">🎨</div>
            )}
          </div>
          {p.photos && p.photos.length > 1 && (
            <div className="mt-2 grid grid-cols-5 gap-2">
              {p.photos.slice(1, 6).map((ph, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={ph}
                  alt=""
                  className="aspect-square rounded-lg border border-stone-200 object-cover"
                />
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            ✓ Verified Homemade
          </span>
          <h1 className="mt-3 text-2xl font-bold text-stone-900">{p.title}</h1>

          <div className="mt-2 flex items-center gap-3 text-sm">
            {p.rating_count > 0 ? (
              <span className="font-semibold text-amber-600">
                ★ {Number(p.rating_avg).toFixed(1)}{" "}
                <span className="font-normal text-stone-500">
                  ({p.rating_count} review{p.rating_count > 1 ? "s" : ""})
                </span>
              </span>
            ) : (
              <span className="text-stone-400">No reviews yet</span>
            )}
            {p.categories && (
              <Link
                href={`/products?category=${p.categories.slug}`}
                className="text-stone-500 underline"
              >
                {p.categories.name}
              </Link>
            )}
          </div>

          <p className="mt-4 text-3xl font-extrabold text-stone-900">
            {formatINR(p.price)}
          </p>

          <div className="mt-3 space-y-1 text-sm text-stone-600">
            <p>
              🕐 Made to order — ready in <b>{p.prep_days} day{p.prep_days !== 1 ? "s" : ""}</b>
            </p>
            <p>
              {p.stock > 0 ? (
                p.stock <= 5 ? (
                  <span className="font-semibold text-orange-600">
                    Only {p.stock} left!
                  </span>
                ) : (
                  <span className="text-emerald-600">In stock</span>
                )
              ) : (
                <span className="font-semibold text-red-600">Out of stock</span>
              )}
            </p>
            <p>🚚 Delivery within Surat city only</p>
          </div>

          <div className="mt-6">
            {sellerUnavailable ? (
              <p className="rounded-xl bg-stone-100 p-4 text-center text-stone-500">
                This shop is temporarily unavailable.
              </p>
            ) : (
              <AddToCart
                item={{
                  productId: p.id,
                  title: p.title,
                  photo: p.photos?.[0] ?? null,
                  price: Number(p.price),
                  qty: 1,
                  stock: p.stock,
                  sellerId: p.seller_id,
                  shopName: p.seller_profiles.shop_name,
                  prepDays: p.prep_days,
                }}
              />
            )}
          </div>

          {/* Seller card — FR-TRUST-04: shop name + area only, never phone/address */}
          <Link
            href={`/shops/${p.seller_profiles.id}`}
            className="mt-6 flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-4 hover:border-amber-400"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl">
              🏠
            </div>
            <div>
              <p className="font-semibold text-stone-800">
                {p.seller_profiles.shop_name}
              </p>
              <p className="text-xs text-stone-500">
                {p.seller_profiles.area}, Surat
                {p.seller_profiles.rating_count > 0 &&
                  ` · ★ ${Number(p.seller_profiles.rating_avg).toFixed(1)}`}
              </p>
            </div>
            <span className="ml-auto text-sm text-amber-700">Visit shop →</span>
          </Link>

          <div className="mt-6">
            <h2 className="font-semibold text-stone-800">About this product</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-600">
              {p.description || "Handmade with care."}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-12">
        <h2 className="text-lg font-bold text-stone-800">Customer reviews</h2>
        {reviews && reviews.length > 0 ? (
          <div className="mt-4 space-y-4">
            {(reviews as Review[]).map((r) => (
              <div key={r.id} className="rounded-xl border border-stone-200 bg-white p-4">
                <p className="text-amber-500">
                  {"★".repeat(r.stars)}
                  <span className="text-stone-300">{"★".repeat(5 - r.stars)}</span>
                </p>
                {r.text && <p className="mt-1 text-sm text-stone-700">{r.text}</p>}
                <p className="mt-1 text-xs text-stone-400">
                  Verified purchase · {new Date(r.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-stone-500">
            No reviews yet. Reviews can only be written by verified buyers.
          </p>
        )}
      </section>
    </div>
  );
}
