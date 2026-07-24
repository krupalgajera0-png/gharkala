import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import StockEditor from "@/components/StockEditor";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SellerProductsPage() {
  const { seller } = await requireSeller();
  const db = createAdminClient();

  const { data: products } = await db
    .from("products")
    .select("*")
    .eq("seller_id", seller.id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-stone-900">My products</h1>
        <Link
          href="/seller/products/new"
          className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
        >
          + Add product
        </Link>
      </div>

      {!products?.length ? (
        <p className="mt-10 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center text-stone-500">
          No products yet. Add your first one!
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {(products as Product[]).map((p) => (
            <div key={p.id} className="flex gap-3 rounded-xl border border-stone-200 bg-white p-3">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                {p.photos?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photos[0]} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl">🎨</div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-stone-800">{p.title}</p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-sm font-bold">{formatINR(p.price)}</p>
                {p.status === "rejected" && p.rejection_reason && (
                  <p className="mt-1 text-xs text-red-600">
                    Reason: {p.rejection_reason}
                  </p>
                )}
                <div className="mt-1 flex items-center gap-3">
                  <StockEditor productId={p.id} stock={p.stock} />
                  <Link
                    href={`/seller/products/${p.id}/edit`}
                    className="text-xs font-medium text-amber-700 underline"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-stone-400">
        Note: changing price or photos of a live product sends it back for
        re-approval. Stock updates apply instantly.
      </p>
    </div>
  );
}
