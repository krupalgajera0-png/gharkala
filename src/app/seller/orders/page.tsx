import { requireSeller } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import SellerOrderActions from "@/components/SellerOrderActions";
import type { OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SellerOrdersPage() {
  const { seller } = await requireSeller();
  const db = createAdminClient();

  const { data: items } = await db
    .from("order_items")
    .select("*, orders!inner(order_no, customer_name, area, delivery_note, payment_mode, status, created_at)")
    .eq("seller_id", seller.id)
    .order("created_at", { ascending: false })
    .limit(100);

  const active = (items as (OrderItem & { orders: { order_no: number; customer_name: string; area: string | null; delivery_note: string | null; payment_mode: string; status: string; created_at: string } })[] | null)?.filter(
    (i) => i.orders.status !== "cancelled"
  );

  const pending = active?.filter((i) => i.item_status === "placed") ?? [];
  const inProgress = active?.filter((i) => ["accepted", "ready", "out_for_delivery"].includes(i.item_status)) ?? [];
  const done = active?.filter((i) => ["delivered", "cancelled", "rejected", "refunded"].includes(i.item_status)) ?? [];

  function ItemCard({ item }: { item: NonNullable<typeof active>[number] }) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-stone-800">
              #{item.orders.order_no} · {item.product_title} × {item.qty}
            </p>
            <p className="mt-0.5 text-xs text-stone-500">
              {new Date(item.created_at).toLocaleString("en-IN")} ·{" "}
              {item.orders.payment_mode === "cod" ? "COD" : "Prepaid"} · Customer:{" "}
              {item.orders.customer_name}
              {item.orders.area ? ` (${item.orders.area})` : ""}
            </p>
            {item.orders.delivery_note && (
              <p className="text-xs text-stone-500">Note: {item.orders.delivery_note}</p>
            )}
          </div>
          <StatusBadge status={item.item_status} />
        </div>

        <div className="mt-2 rounded-lg bg-stone-50 px-3 py-2 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-500">Item total</span>
            <span>{formatINR(item.unit_price * item.qty)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Commission ({item.commission_pct}%)</span>
            <span className="text-red-500">− {formatINR(item.commission_amt)}</span>
          </div>
          <div className="flex justify-between font-bold text-emerald-700">
            <span>You earn</span>
            <span>{formatINR(item.seller_margin)}</span>
          </div>
        </div>

        {item.item_status === "placed" && (
          <p className="mt-2 text-xs font-medium text-orange-600">
            ⏰ Respond by {new Date(item.accept_deadline).toLocaleString("en-IN")} or
            this order auto-cancels.
          </p>
        )}

        <SellerOrderActions itemId={item.id} status={item.item_status} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-bold text-stone-900">
          🔔 New orders {pending.length > 0 && `(${pending.length})`}
        </h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">No new orders right now.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {pending.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        )}
      </section>

      {inProgress.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-stone-900">In progress</h2>
          <div className="mt-3 space-y-3">
            {inProgress.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-stone-900">History</h2>
          <div className="mt-3 space-y-3">
            {done.map((i) => (
              <ItemCard key={i.id} item={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
