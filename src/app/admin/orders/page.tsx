import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import ItemStatusControls from "@/components/admin/ItemStatusControls";
import type { Order, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

// FR-ADM-03 — view/search all orders, change status, refunds
export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const db = createAdminClient();

  let query = db
    .from("orders")
    .select("*, order_items(*, seller_profiles(shop_name, area))")
    .order("created_at", { ascending: false })
    .limit(100);

  if (q) {
    if (/^\d+$/.test(q)) query = query.eq("order_no", Number(q));
    else query = query.or(`customer_name.ilike.%${q}%,customer_phone.ilike.%${q}%`);
  }

  const { data: orders } = await query;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-stone-900">Orders</h1>
        <form action="/admin/orders" className="flex gap-2">
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Order # / name / phone"
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button className="rounded-lg bg-stone-800 px-4 py-2 text-sm font-semibold text-white">
            Search
          </button>
        </form>
      </div>

      <div className="mt-4 space-y-4">
        {((orders as (Order & { order_items: (OrderItem & { seller_profiles: { shop_name: string; area: string } })[] })[]) ?? []).map((o) => (
          <div key={o.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-bold text-stone-800">
                  #{o.order_no} · {o.customer_name} · {o.customer_phone}
                </p>
                <p className="text-xs text-stone-500">
                  {new Date(o.created_at).toLocaleString("en-IN")} ·{" "}
                  {o.payment_mode.toUpperCase()} · <StatusBadge status={o.payment_status} /> ·{" "}
                  <StatusBadge status={o.status} />
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  📍 {o.address}, {o.area ? o.area + ", " : ""}{o.pincode}
                  {o.delivery_note && ` · Note: ${o.delivery_note}`}
                </p>
              </div>
              <p className="text-lg font-bold">{formatINR(o.total)}</p>
            </div>

            <div className="mt-3 space-y-2 border-t border-stone-100 pt-3">
              {o.order_items.map((i) => (
                <div key={i.id} className="rounded-lg bg-stone-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      <b>{i.product_title}</b> × {i.qty} —{" "}
                      {i.seller_profiles?.shop_name} ({i.seller_profiles?.area})
                    </span>
                    <span className="flex items-center gap-2">
                      {formatINR(i.unit_price * i.qty)}
                      <StatusBadge status={i.item_status} />
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Commission {i.commission_pct}% = {formatINR(i.commission_amt)} · Seller
                    margin {formatINR(i.seller_margin)}
                    {i.reject_reason && ` · ${i.reject_reason}`}
                  </p>
                  <ItemStatusControls itemId={i.id} status={i.item_status} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
