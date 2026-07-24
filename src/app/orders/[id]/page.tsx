import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import OrderItemActions from "@/components/OrderItemActions";
import type { Order, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

const STEPS: { key: string; label: string }[] = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "ready", label: "Ready" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { id } = await params;
  const { placed } = await searchParams;
  const { userId, profile } = await requireUser();
  const db = createAdminClient();

  const { data: order } = await db
    .from("orders")
    .select("*, order_items(*, seller_profiles(id, shop_name, area), reviews(id, stars))")
    .eq("id", id)
    .single();

  if (!order) notFound();
  const o = order as Order & { order_items: (OrderItem & { reviews: { id: string }[] })[] };
  if (o.customer_id !== userId && !profile.is_admin) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      {placed && (
        <div className="mb-6 rounded-xl bg-emerald-50 p-4 text-center">
          <p className="text-3xl">🎉</p>
          <p className="mt-1 font-bold text-emerald-800">Order placed successfully!</p>
          <p className="text-sm text-emerald-700">
            Sellers have been notified and will confirm soon.
          </p>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">Order #{o.order_no}</h1>
        <span className="text-lg font-bold">{formatINR(o.total)}</span>
      </div>
      <p className="mt-1 text-sm text-stone-500">
        {new Date(o.created_at).toLocaleString("en-IN")} ·{" "}
        {o.payment_mode === "cod" ? "Cash on Delivery" : "Paid online"} ·{" "}
        <StatusBadge status={o.payment_status} />
      </p>

      <div className="mt-6 space-y-4">
        {o.order_items.map((item) => {
          const stepIdx = STEPS.findIndex((s) => s.key === item.item_status);
          const terminated = ["cancelled", "rejected", "refunded"].includes(item.item_status);
          return (
            <div key={item.id} className="rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                  {item.product_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.product_photo} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xl">🎨</div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-stone-800">{item.product_title}</p>
                  <p className="text-xs text-stone-500">
                    {item.seller_profiles?.shop_name} · Qty {item.qty} ·{" "}
                    {formatINR(item.unit_price * item.qty)}
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={item.item_status} />
                    {item.reject_reason && (
                      <span className="ml-2 text-xs text-red-600">{item.reject_reason}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress timeline */}
              {!terminated && (
                <div className="mt-4 flex items-center">
                  {STEPS.map((s, i) => (
                    <div key={s.key} className="flex flex-1 items-center last:flex-none">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                            i <= stepIdx
                              ? "bg-emerald-500 text-white"
                              : "bg-stone-200 text-stone-400"
                          }`}
                        >
                          {i <= stepIdx ? "✓" : i + 1}
                        </div>
                        <span className="mt-1 w-14 text-center text-[9px] leading-tight text-stone-500">
                          {s.label}
                        </span>
                      </div>
                      {i < STEPS.length - 1 && (
                        <div
                          className={`mx-1 h-0.5 flex-1 -translate-y-2 ${i < stepIdx ? "bg-emerald-400" : "bg-stone-200"}`}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              <OrderItemActions item={item} hasReview={(item.reviews?.length ?? 0) > 0} />
            </div>
          );
        })}
      </div>

      <div className="mt-6 rounded-xl border border-stone-200 bg-white p-4 text-sm">
        <h2 className="font-semibold text-stone-800">Delivery details</h2>
        <p className="mt-2 text-stone-600">{o.customer_name}</p>
        <p className="text-stone-600">{o.address}</p>
        <p className="text-stone-600">
          {o.area ? o.area + ", " : ""}Surat — {o.pincode}
        </p>
        {o.delivery_note && (
          <p className="mt-1 text-stone-500">Note: {o.delivery_note}</p>
        )}
        <div className="mt-3 border-t border-stone-100 pt-3">
          <div className="flex justify-between">
            <span className="text-stone-600">Subtotal</span>
            <span>{formatINR(o.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-600">Delivery fee</span>
            <span>{o.delivery_fee > 0 ? formatINR(o.delivery_fee) : "FREE"}</span>
          </div>
          <div className="mt-1 flex justify-between font-bold">
            <span>Total</span>
            <span>{formatINR(o.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
