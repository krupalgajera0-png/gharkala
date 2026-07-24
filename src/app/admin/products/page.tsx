import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import ReviewButtons from "@/components/admin/ReviewButtons";
import { reviewProduct, toggleFeatured } from "@/app/admin/actions";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const db = createAdminClient();
  const { data: products } = await db
    .from("products")
    .select("*, seller_profiles(id, shop_name, area), categories(name)")
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = (products as (Product & {
    categories: { name: string } | null;
  })[] | null) ?? [];
  const pending = rows.filter((p) => p.status === "pending");
  const others = rows.filter((p) => p.status !== "pending");

  function Card({ p }: { p: (typeof rows)[number] }) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex gap-3">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-100">
            {p.photos?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.photos[0]} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-2xl">🎨</div>
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-stone-800">{p.title}</p>
                <p className="text-xs text-stone-500">
                  {p.seller_profiles?.shop_name} · {p.categories?.name ?? "No category"} ·{" "}
                  {formatINR(p.price)} · stock {p.stock} · {p.prep_days}d prep
                </p>
                {p.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-stone-600">{p.description}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-1">
                <StatusBadge status={p.status} />
                {p.featured && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                    ⭐ FEATURED
                  </span>
                )}
              </div>
            </div>

            {p.photos && p.photos.length > 1 && (
              <div className="mt-2 flex gap-1.5">
                {p.photos.slice(1).map((ph, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={ph} alt="" className="h-12 w-12 rounded border border-stone-200 object-cover" />
                ))}
              </div>
            )}

            {p.status === "pending" && (
              <ReviewButtons
                onDecide={async (d, r) => {
                  "use server";
                  return reviewProduct(p.id, d === "__approve__" ? "live" : "rejected", r);
                }}
              />
            )}
            {p.status === "live" && (
              <ReviewButtons
                approveLabel={p.featured ? "Unfeature" : "⭐ Feature on home"}
                rejectLabel="Hide"
                onDecide={async (d, r) => {
                  "use server";
                  if (d === "__approve__") return toggleFeatured(p.id, !p.featured);
                  return reviewProduct(p.id, "hidden", r);
                }}
              />
            )}
            {(p.status === "rejected" || p.status === "hidden") && (
              <ReviewButtons
                approveLabel="Make live"
                rejectLabel="Keep hidden"
                onDecide={async (d, r) => {
                  "use server";
                  return reviewProduct(p.id, d === "__approve__" ? "live" : p.status, r);
                }}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-xl font-bold text-stone-900">
          Pending approval {pending.length > 0 && `(${pending.length})`}
        </h1>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Queue is empty 🎉</p>
        ) : (
          <div className="mt-3 space-y-3">
            {pending.map((p) => (
              <Card key={p.id} p={p} />
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="text-lg font-bold text-stone-900">All products</h2>
        <div className="mt-3 space-y-3">
          {others.map((p) => (
            <Card key={p.id} p={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
