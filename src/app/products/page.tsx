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
  const activeCat = (categories as Category[] | null)?.find(
    (c) => c.slug === params.category
  );
  if (params.category && activeCat) {
    query = query.eq("category_id", activeCat.id);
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

  const pageTitle = params.q
    ? `Results for “${params.q}”`
    : activeCat?.name ?? "All products";

  return (
    <div>
      {/* Page title banner */}
      <section className="bg-mist">
        <div className="mx-auto max-w-7xl px-4 py-12 text-center">
          <h1 className="font-display text-3xl text-ink sm:text-4xl">{pageTitle}</h1>
          <p className="mt-2 text-[12px] uppercase tracking-[0.25em] text-ink-faint">
            <Link href="/" className="transition-colors hover:text-brand-500">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-ink">Shop</span>
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        {/* Search */}
        <form action="/products" className="mx-auto flex max-w-xl">
          {params.category && (
            <input type="hidden" name="category" value={params.category} />
          )}
          <input
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search handmade products…"
            className="w-full border border-line bg-white px-4 py-3 text-sm outline-none transition-colors focus:border-brand-500"
          />
          <button className="shrink-0 bg-ink px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-brand-500">
            Search
          </button>
        </form>

        {/* Category chips */}
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <Link
            href={qs({ category: undefined })}
            className={`border px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] transition-colors ${
              !params.category
                ? "border-ink bg-ink text-white"
                : "border-line bg-white text-ink-soft hover:border-brand-500 hover:text-brand-500"
            }`}
          >
            All
          </Link>
          {((categories as Category[]) ?? []).map((c) => (
            <Link
              key={c.id}
              href={qs({ category: c.slug })}
              className={`border px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                params.category === c.slug
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink-soft hover:border-brand-500 hover:text-brand-500"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>

        {/* Sort + price filter */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 border-y border-line py-3 text-sm lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-ink-faint">
              Sort by
            </span>
            {[
              ["newest", "Newest"],
              ["price_asc", "Price ↑"],
              ["price_desc", "Price ↓"],
              ["rating", "Top rated"],
            ].map(([key, label]) => (
              <Link
                key={key}
                href={qs({ sort: key })}
                className={`px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                  (params.sort ?? "newest") === key
                    ? "bg-ink text-white"
                    : "text-ink-soft hover:text-brand-500"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
          <form action="/products" className="flex items-center gap-1.5">
            {params.q && <input type="hidden" name="q" value={params.q} />}
            {params.category && (
              <input type="hidden" name="category" value={params.category} />
            )}
            <input
              name="min"
              defaultValue={params.min ?? ""}
              placeholder="₹ min"
              inputMode="numeric"
              className="w-20 border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500"
            />
            <span className="text-ink-faint">–</span>
            <input
              name="max"
              defaultValue={params.max ?? ""}
              placeholder="₹ max"
              inputMode="numeric"
              className="w-20 border border-line bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-500"
            />
            <button className="border border-ink px-4 py-1.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink transition-colors hover:bg-ink hover:text-white">
              Go
            </button>
          </form>
        </div>

        {/* Grid */}
        {products && products.length > 0 ? (
          <>
            <p className="mt-6 text-center text-xs uppercase tracking-[0.2em] text-ink-faint">
              {products.length} product{products.length === 1 ? "" : "s"}
            </p>
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {(products as Product[]).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </>
        ) : (
          <p className="mx-auto mt-12 max-w-lg border border-dashed border-line bg-mist p-10 text-center text-sm text-ink-faint">
            No products found. Try a different search or category.
          </p>
        )}
      </div>
    </div>
  );
}
