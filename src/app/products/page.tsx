import { createAdminClient } from "@/lib/supabase/admin";
import ProductCard from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Search = {
  q?: string;
  category?: string;
  min?: string;
  max?: string;
  sort?: string;
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const db = createAdminClient();

  const { data: categories } = await db
    .from("categories")
    .select("*")
    .eq("active", true)
    .order("sort_order");

  let query = db
    .from("products")
    .select(
      "*, seller_profiles!inner(id, shop_name, area, rating_avg, vacation_mode, status), categories(id, name, slug)"
    )
    .eq("status", "live")
    .eq("seller_profiles.vacation_mode", false)
    .eq("seller_profiles.status", "approved");

  if (params.q) {
    query = query.or(`title.ilike.%${params.q}%,description.ilike.%${params.q}%`);
  }
  if (params.category) {
    const cat = (categories as Category[] | null)?.find(
      (c) => c.slug === params.category
    );
    if (cat) query = query.eq("category_id", cat.id);
  }
  if (params.min) query = query.gte("price", Number(params.min));
  if (params.max) query = query.lte("price", Number(params.max));

  switch (params.sort) {
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    case "rating":
      query = query.order("rating_avg", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data: products } = await query.limit(60);

  const qs = (over: Partial<Search>) => {
    const merged = { ...params, ...over };
    const sp = new URLSearchParams();
    Object.entries(merged).forEach(([k, v]) => v && sp.set(k, String(v)));
    return `/products?${sp.toString()}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="text-2xl font-bold text-stone-900">
        {params.q ? `Results for “${params.q}”` : "All products"}
      </h1>

      {/* Search */}
      <form action="/products" className="mt-4 flex gap-2">
        {params.category && (
          <input type="hidden" name="category" value={params.category} />
        )}
        <input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Search handmade products…"
          className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <button className="rounded-lg bg-amber-600 px-5 py-2.5 font-semibold text-white hover:bg-amber-700">
          Search
        </button>
      </form>

      {/* Category chips */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        <Link
          href={qs({ category: undefined })}
          className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-sm ${!params.category ? "border-amber-600 bg-amber-600 text-white" : "border-stone-300 bg-white text-stone-700"}`}
        >
          All
        </Link>
        {((categories as Category[]) ?? []).map((c) => (
          <Link
            key={c.id}
            href={qs({ category: c.slug })}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-sm ${params.category === c.slug ? "border-amber-600 bg-amber-600 text-white" : "border-stone-300 bg-white text-stone-700"}`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {/* Sort + price filter */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-stone-500">Sort:</span>
        {[
          ["newest", "Newest"],
          ["price_asc", "Price ↑"],
          ["price_desc", "Price ↓"],
          ["rating", "Rating"],
        ].map(([key, label]) => (
          <Link
            key={key}
            href={qs({ sort: key })}
            className={`rounded-lg px-2.5 py-1 ${(params.sort ?? "newest") === key ? "bg-stone-800 text-white" : "bg-white text-stone-600 border border-stone-300"}`}
          >
            {label}
          </Link>
        ))}
        <form action="/products" className="ml-auto flex items-center gap-1">
          {params.q && <input type="hidden" name="q" value={params.q} />}
          {params.category && (
            <input type="hidden" name="category" value={params.category} />
          )}
          <input
            name="min"
            defaultValue={params.min ?? ""}
            placeholder="₹ min"
            inputMode="numeric"
            className="w-20 rounded-lg border border-stone-300 bg-white px-2 py-1"
          />
          <span className="text-stone-400">–</span>
          <input
            name="max"
            defaultValue={params.max ?? ""}
            placeholder="₹ max"
            inputMode="numeric"
            className="w-20 rounded-lg border border-stone-300 bg-white px-2 py-1"
          />
          <button className="rounded-lg border border-stone-300 bg-white px-3 py-1 hover:bg-stone-100">
            Go
          </button>
        </form>
      </div>

      {/* Grid */}
      {products && products.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {(products as Product[]).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <p className="mt-10 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center text-stone-500">
          No products found. Try a different search or category.
        </p>
      )}
    </div>
  );
}
