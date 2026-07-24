import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import type { Order, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const { userId } = await requireUser();
  const db = createAdminClient();

  const { data: orders } = await db
    .from("orders")
    .select("*, order_items(*)")
    .eq("customer_id", userId)
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">My orders</h1>

      {!orders?.length ? (
        <div className="mt-10 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center text-stone-500">
          No orders yet.{" "}
          <Link href="/products" className="text-amber-700 underline">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {(orders as Order[]).map((o) => (
            <Link
              key={o.id}
              href={`/orders/${o.id}`}
              className="block rounded-xl border border-stone-200 bg-white p-4 hover:border-amber-400"
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold text-stone-800">Order #{o.order_no}</p>
                <span className="text-sm font-bold">{formatINR(o.total)}</span>
              </div>
              <p className="mt-0.5 text-xs text-stone-500">
                {new Date(o.created_at).toLocaleString("en-IN")} ·{" "}
                {o.payment_mode === "cod" ? "Cash on Delivery" : "Paid online"}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(o.order_items ?? []).map((i: OrderItem) => (
                  <span key={i.id} className="flex items-center gap-1.5 text-sm text-stone-600">
                    {i.product_title} × {i.qty} <StatusBadge status={i.item_status} />
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
