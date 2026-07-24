import { requireSeller } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import UpiForm from "@/components/UpiForm";
import type { Payout, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

// FR-SELL-07 + 3.4.4 — full transparency: due / paid / commission
export default async function SellerPayoutsPage() {
  const { seller } = await requireSeller();
  const db = createAdminClient();

  const { data: payouts } = await db
    .from("payouts")
    .select("*, order_items(product_title, qty, unit_price, commission_pct, commission_amt, orders:order_id(order_no))")
    .eq("seller_id", seller.id)
    .order("created_at", { ascending: false });

  const rows = (payouts as (Payout & {
    order_items: OrderItem & { orders: { order_no: number } };
  })[] | null) ?? [];

  const due = rows.filter((p) => p.status === "due").reduce((s, p) => s + Number(p.amount), 0);
  const paid = rows.filter((p) => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0);
  const commission = rows.reduce(
    (s, p) => s + Number(p.order_items?.commission_amt ?? 0),
    0
  );

  return (
    <div>
      <h1 className="text-xl font-bold text-stone-900">Earnings</h1>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-yellow-50 p-4 text-center">
          <p className="text-xs text-yellow-700">Amount due</p>
          <p className="mt-1 text-lg font-bold text-yellow-800">{formatINR(due)}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-4 text-center">
          <p className="text-xs text-emerald-700">Total paid</p>
          <p className="mt-1 text-lg font-bold text-emerald-800">{formatINR(paid)}</p>
        </div>
        <div className="rounded-xl bg-stone-100 p-4 text-center">
          <p className="text-xs text-stone-500">Commission deducted</p>
          <p className="mt-1 text-lg font-bold text-stone-700">{formatINR(commission)}</p>
        </div>
      </div>

      <div className="mt-4">
        <UpiForm upiId={seller.upi_id} />
      </div>

      <h2 className="mt-6 font-semibold text-stone-800">Per-order payouts</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-stone-500">
          Payouts appear here after your items are delivered.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {rows.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3 text-sm"
            >
              <div>
                <p className="font-medium text-stone-800">
                  #{p.order_items?.orders?.order_no} · {p.order_items?.product_title} ×{" "}
                  {p.order_items?.qty}
                </p>
                <p className="text-xs text-stone-500">
                  {formatINR(Number(p.order_items?.unit_price ?? 0) * Number(p.order_items?.qty ?? 0))} −{" "}
                  {p.order_items?.commission_pct}% commission
                  {p.status === "paid" && p.upi_reference && ` · UPI ref: ${p.upi_reference}`}
                  {p.status === "withheld" && p.withheld_reason && ` · ${p.withheld_reason}`}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold">{formatINR(p.amount)}</p>
                <StatusBadge status={p.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
