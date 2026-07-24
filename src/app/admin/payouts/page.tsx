import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import PayoutControls from "@/components/admin/PayoutControls";
import CodCashForm from "@/components/admin/CodCashForm";
import type { Payout, OrderItem, Order } from "@/lib/types";

export const dynamic = "force-dynamic";

type PayoutRow = Payout & {
  seller_profiles: { shop_name: string; upi_id: string | null };
  order_items: OrderItem & {
    orders: { order_no: number; payment_mode: string; payment_status: string };
  };
};

// FR-ADM-04 — payout queue + COD reconciliation
export default async function AdminPayoutsPage() {
  const db = createAdminClient();

  const [{ data: payouts }, { data: codOrders }] = await Promise.all([
    db
      .from("payouts")
      .select(
        "*, seller_profiles!inner(shop_name, upi_id), order_items!inner(product_title, qty, unit_price, commission_amt, orders:order_id(order_no, payment_mode, payment_status))"
      )
      .order("created_at", { ascending: false }),
    db
      .from("orders")
      .select("*")
      .eq("payment_mode", "cod")
      .in("status", ["confirmed", "completed"])
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const rows = (payouts as PayoutRow[] | null) ?? [];
  const due = rows.filter((p) => p.status === "due");
  const others = rows.filter((p) => p.status !== "due");

  const cod = (codOrders as Order[] | null) ?? [];
  const codPending = cod.filter((o) => o.cod_cash_received == null);
  const codCollected = cod
    .filter((o) => o.cod_cash_received != null)
    .reduce((s, o) => s + Number(o.cod_cash_received), 0);
  const codExpected = cod.reduce((s, o) => s + Number(o.total), 0);

  function Row({ p }: { p: PayoutRow }) {
    const codHold =
      p.order_items.orders.payment_mode === "cod" &&
      p.order_items.orders.payment_status !== "cod_collected";
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div>
            <p className="font-semibold text-stone-800">
              {p.seller_profiles.shop_name} — {formatINR(p.amount)}
            </p>
            <p className="text-xs text-stone-500">
              #{p.order_items.orders.order_no} · {p.order_items.product_title} ×{" "}
              {p.order_items.qty} · UPI: {p.seller_profiles.upi_id ?? "⚠️ not set"}
              {p.status === "paid" && p.upi_reference && ` · ref ${p.upi_reference}`}
              {p.withheld_reason && ` · ${p.withheld_reason}`}
            </p>
            {codHold && (
              <p className="text-xs font-semibold text-orange-600">
                ⚠️ COD — release only after cash reconciled (3.4.3)
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={p.status} />
            {p.status === "due" && <PayoutControls payoutId={p.id} />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-xl font-bold text-stone-900">
          Payouts due ({due.length}) —{" "}
          {formatINR(due.reduce((s, p) => s + Number(p.amount), 0))}
        </h1>
        <div className="mt-3 space-y-2">
          {due.length === 0 ? (
            <p className="text-sm text-stone-500">Nothing due. 🎉</p>
          ) : (
            due.map((p) => <Row key={p.id} p={p} />)
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-stone-900">💵 COD reconciliation</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-stone-100 p-3 text-center">
            <p className="text-xs text-stone-500">Expected (COD orders)</p>
            <p className="font-bold">{formatINR(codExpected)}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-center">
            <p className="text-xs text-emerald-700">Cash recorded</p>
            <p className="font-bold text-emerald-800">{formatINR(codCollected)}</p>
          </div>
          <div className="rounded-xl bg-yellow-50 p-3 text-center">
            <p className="text-xs text-yellow-700">Orders awaiting cash entry</p>
            <p className="font-bold text-yellow-800">{codPending.length}</p>
          </div>
        </div>
        {codPending.length > 0 && (
          <div className="mt-3 space-y-2">
            {codPending.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-sm"
              >
                <span>
                  <b>#{o.order_no}</b> · {o.customer_name} · <StatusBadge status={o.status} />
                </span>
                <CodCashForm orderId={o.id} total={Number(o.total)} received={o.cod_cash_received} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-stone-900">Payout history</h2>
        <div className="mt-3 space-y-2">
          {others.map((p) => (
            <Row key={p.id} p={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
