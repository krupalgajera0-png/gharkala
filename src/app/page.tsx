import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import ProductCard from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";

export const revalidate = 60;

export default async function HomePage() {
  const db = createAdminClient();

  const [{ data: categories }, { data: featured }, { data: latest }] =
    await Promise.all([
      db.from("categories").select("*").eq("active", true).order("sort_order"),
      db
        .from("products")
        .select("*, seller_profiles!inner(id, shop_name, area, rating_avg, vacation_mode, status)")
        .eq("status", "live")
        .eq("featured", true)
        .eq("seller_profiles.vacation_mode", false)
        .eq("seller_profiles.status", "approved")
        .limit(8),
      db
        .from("products")
        .select("*, seller_profiles!inner(id, shop_name, area, rating_avg, vacation_mode, status)")
        .eq("status", "live")
        .eq("seller_profiles.vacation_mode", false)
        .eq("seller_profiles.status", "approved")
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

  return (
    <div className="mx-auto max-w-6xl px-4">
      {/* Hero */}
      <section className="my-8 rounded-2xl bg-gradient-to-br from-amber-100 via-orange-50 to-rose-50 p-8 text-center sm:p-14">
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-700">
          ✓ Every product verified · Made in Surat homes
        </p>
        <h1 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-5xl">
          Homemade, with love.
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-stone-600">
          Handcrafted décor, jewelry, candles, crochet and gifts — made by
          talented home-makers of Surat, delivered to your door.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/products"
            className="rounded-xl bg-amber-600 px-6 py-3 font-semibold text-white shadow hover:bg-amber-700"
          >
            Shop now
          </Link>
          <Link
            href="/seller/apply"
            className="rounded-xl border border-amber-600 px-6 py-3 font-semibold text-amber-700 hover:bg-amber-50"
          >
            Become a seller
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section className="my-10">
        <h2 className="text-lg font-bold text-stone-800">Shop by category</h2>
        <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
          {((categories as Category[]) ?? []).map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className="whitespace-nowrap rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-amber-500 hover:text-amber-700"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured && featured.length > 0 && (
        <section className="my-10">
          <h2 className="text-lg font-bold text-stone-800">Featured</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {(featured as Product[]).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Latest */}
      <section className="my-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-stone-800">New arrivals</h2>
          <Link href="/products" className="text-sm font-medium text-amber-700 underline">
            View all →
          </Link>
        </div>
        {latest && latest.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {(latest as Product[]).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-500">
            No products yet — sellers are being onboarded. Check back soon!
          </p>
        )}
      </section>
    </div>
  );
}
