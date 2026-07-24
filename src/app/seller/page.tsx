import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";
import StatusBadge from "@/components/StatusBadge";
import VacationToggle from "@/components/VacationToggle";

export const dynamic = "force-dynamic";

export default async function SellerDashboard() {
  const { seller } = await requireSeller();
  const db = createAdminClient();

  if (seller.status !== "approved") {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center">
        <p className="text-4xl">
          {seller.status === "pending" ? "⏳" : seller.status === "rejected" ? "😔" : "🚫"}
        </p>
        <h1 className="mt-3 text-xl font-bold text-stone-800">
          {seller.status === "pending" && "Application under review"}
          {seller.status === "rejected" && "Application not approved"}
          {seller.status === "suspended" && "Shop suspended"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          {seller.status === "pending" &&
            "We review every shop personally to keep quality high. You'll be notified once approved."}
          {seller.status === "rejected" &&
            (seller.rejection_reason || "Please contact us for details.")}
          {seller.status === "suspended" &&
            "Please contact the gharkala team to resolve this."}
        </p>
      </div>
    );
  }

  const [
    { count: liveCount },
    { count: pendingCount },
    { count: newOrders },
    { data: payouts },
  ] = await Promise.all([
    db.from("products").select("id", { count: "exact", head: true }).eq("seller_id", seller.id).eq("status", "live"),
    db.from("products").select("id", { count: "exact", head: true }).eq("seller_id", seller.id).eq("status", "pending"),
    db.from("order_items").select("id", { count: "exact", head: true }).eq("seller_id", seller.id).eq("item_status", "placed"),
    db.from("payouts").select("amount, status").eq("seller_id", seller.id),
  ]);

  const due = (payouts ?? []).filter((p) => p.status === "due").reduce((s, p) => s + Number(p.amount), 0);
  const paid = (payouts ?? []).filter((p) => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{seller.shop_name}</h1>
          <p className="text-sm text-stone-500">
            {seller.area}, Surat · <StatusBadge status={seller.status} />
          </p>
        </div>
        <VacationToggle on={seller.vacation_mode} />
      </div>

      {newOrders! > 0 && (
        <Link
          href="/seller/orders"
          className="mt-4 block rounded-xl bg-amber-600 p-4 text-center font-bold text-white shadow hover:bg-amber-700"
        >
          🔔 {newOrders} new order{newOrders! > 1 ? "s" : ""} waiting — tap to respond
        </Link>
      )}

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Live products", String(liveCount ?? 0), "/seller/products"],
          ["Pending review", String(pendingCount ?? 0), "/seller/products"],
          ["Amount due", formatINR(due), "/seller/payouts"],
          ["Total paid", formatINR(paid), "/seller/payouts"],
        ].map(([label, value, href]) => (
          <Link
            key={label}
            href={href}
            className="rounded-xl border border-stone-200 bg-white p-4 hover:border-amber-400"
          >
            <p className="text-xs text-stone-500">{label}</p>
            <p className="mt-1 text-xl font-bold text-stone-900">{value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 flex gap-3">
        <Link
          href="/seller/products/new"
          className="rounded-xl bg-amber-600 px-5 py-3 font-semibold text-white shadow hover:bg-amber-700"
        >
          + Add product
        </Link>
        <Link
          href="/seller/orders"
          className="rounded-xl border border-stone-300 bg-white px-5 py-3 font-semibold text-stone-700 hover:bg-stone-50"
        >
          View orders
        </Link>
      </div>
    </div>
  );
}
