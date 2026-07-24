import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import ItemStatusControls from "@/components/admin/ItemStatusControls";
import CodCashForm from "@/components/admin/CodCashForm";
import type { OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

type Row = OrderItem & {
  orders: {
    id: string;
    order_no: number;
    customer_name: string;
    customer_phone: string;
    address: string;
    area: string | null;
    pincode: string;
    delivery_note: string | null;
    payment_mode: string;
    total: number;
    cod_cash_received: number | null;
  };
  seller_profiles: { shop_name: string; area: string; address: string };
};

// FR-ORD-04 — delivery board: pickups & deliveries grouped by area
export default async function AdminDeliveryPage() {
  const db = createAdminClient();

  const { data } = await db
    .from("order_items")
    .select(
      "*, orders!inner(id, order_no, customer_name, customer_phone, address, area, pincode, delivery_note, payment_mode, total, cod_cash_received), seller_profiles!inner(shop_name, area, address)"
    )
    .in("item_status", ["ready", "out_for_delivery"])
    .order("ready_at", { ascending: true });

  const rows = (data as Row[] | null) ?? [];
  const pickups = rows.filter((r) => r.item_status === "ready");
  const deliveries = rows.filter((r) => r.item_status === "out_for_delivery");

  const groupByArea = (list: Row[], key: (r: Row) => string) =>
    list.reduce<Record<string, Row[]>>((acc, r) => {
      (acc[key(r)] ??= []).push(r);
      return acc;
    }, {});

  const pickupsByArea = groupByArea(pickups, (r) => r.seller_profiles.area || "Unknown");
  const deliveriesByArea = groupByArea(deliveries, (r) => r.orders.area || r.orders.pincode);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-xl font-bold text-stone-900">
          📦 Pickups needed ({pickups.length})
        </h1>
        {pickups.length === 0 && (
          <p className="mt-2 text-sm text-stone-500">Nothing waiting for pickup.</p>
        )}
        {Object.entries(pickupsByArea).map(([area, list]) => (
          <div key={area} className="mt-4">
            <h2 className="font-semibold text-amber-700">📍 {area}</h2>
            <div className="mt-2 space-y-2">
              {list.map((r) => (
                <div key={r.id} className="rounded-xl border border-stone-200 bg-white p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <b>#{r.orders.order_no}</b> · {r.product_title} × {r.qty}
                    </span>
                    <StatusBadge status={r.item_status} />
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Pickup from: <b>{r.seller_profiles.shop_name}</b> —{" "}
                    {r.seller_profiles.address}
                  </p>
                  <ItemStatusControls itemId={r.id} status={r.item_status} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section>
        <h1 className="text-xl font-bold text-stone-900">
          🛵 Out for delivery ({deliveries.length})
        </h1>
        {deliveries.length === 0 && (
          <p className="mt-2 text-sm text-stone-500">No active deliveries.</p>
        )}
        {Object.entries(deliveriesByArea).map(([area, list]) => (
          <div key={area} className="mt-4">
            <h2 className="font-semibold text-orange-700">📍 {area}</h2>
            <div className="mt-2 space-y-2">
              {list.map((r) => (
                <div key={r.id} className="rounded-xl border border-stone-200 bg-white p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <b>#{r.orders.order_no}</b> · {r.product_title} × {r.qty}
                      {r.orders.payment_mode === "cod" && (
                        <span className="ml-2 rounded bg-yellow-100 px-1.5 py-0.5 text-[10px] font-bold text-yellow-800">
                          COD {formatINR(r.orders.total)}
                        </span>
                      )}
                    </span>
                    <StatusBadge status={r.item_status} />
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Deliver to: <b>{r.orders.customer_name}</b> · {r.orders.customer_phone}
                    <br />
                    {r.orders.address}, {r.orders.area ? r.orders.area + ", " : ""}
                    {r.orders.pincode}
                    {r.orders.delivery_note && (
                      <>
                        <br />
                        Note: {r.orders.delivery_note}
                      </>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <ItemStatusControls itemId={r.id} status={r.item_status} />
                    {r.orders.payment_mode === "cod" && (
                      <CodCashForm
                        orderId={r.orders.id}
                        total={Number(r.orders.total)}
                        received={r.orders.cod_cash_received}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
