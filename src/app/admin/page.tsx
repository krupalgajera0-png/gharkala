import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatINR } from "@/lib/commission";

export const dynamic = "force-dynamic";

// FR-ADM-06 — admin dashboard
export default async function AdminDashboard() {
  const db = createAdminClient();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    { data: todayOrders },
    { count: pendingSellers },
    { count: pendingProducts },
    { count: pendingPayouts },
    { count: pendingDeliveries },
    { count: newItems },
    { count: openDisputes },
    { data: allDelivered },
  ] = await Promise.all([
    db.from("orders").select("total, payment_mode").gte("created_at", todayStart.toISOString()),
    db.from("seller_profiles").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("products").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("payouts").select("id", { count: "exact", head: true }).eq("status", "due"),
    db.from("order_items").select("id", { count: "exact", head: true }).in("item_status", ["ready", "out_for_delivery"]),
    db.from("order_items").select("id", { count: "exact", head: true }).eq("item_status", "placed"),
    db.from("disputes").select("id", { count: "exact", head: true }).eq("status", "open"),
    db.from("order_items").select("commission_amt").eq("item_status", "delivered"),
  ]);

  const todayRevenue = (todayOrders ?? []).reduce((s, o) => s + Number(o.total), 0);
  const totalCommission = (allDelivered ?? []).reduce((s, i) => s + Number(i.commission_amt), 0);

  const cards: [string, string, string, boolean][] = [
    ["Today's orders", String(todayOrders?.length ?? 0), "/admin/orders", false],
    ["Today's revenue", formatINR(todayRevenue), "/admin/orders", false],
    ["Commission earned (all-time)", formatINR(totalCommission), "/admin/orders", false],
    ["Awaiting seller response", String(newItems ?? 0), "/admin/orders", (newItems ?? 0) > 0],
    ["Pending seller approvals", String(pendingSellers ?? 0), "/admin/sellers", (pendingSellers ?? 0) > 0],
    ["Pending product approvals", String(pendingProducts ?? 0), "/admin/products", (pendingProducts ?? 0) > 0],
    ["Pending deliveries", String(pendingDeliveries ?? 0), "/admin/delivery", (pendingDeliveries ?? 0) > 0],
    ["Payouts due", String(pendingPayouts ?? 0), "/admin/payouts", (pendingPayouts ?? 0) > 0],
    ["Open disputes", String(openDisputes ?? 0), "/admin/disputes", (openDisputes ?? 0) > 0],
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-stone-900">Admin dashboard</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {cards.map(([label, value, href, alert]) => (
          <Link
            key={label}
            href={href}
            className={`rounded-xl border p-4 transition hover:shadow ${
              alert
                ? "border-amber-400 bg-amber-50"
                : "border-stone-200 bg-white"
            }`}
          >
            <p className="text-xs text-stone-500">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${alert ? "text-amber-700" : "text-stone-900"}`}>
              {value}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
