import { createAdminClient } from "@/lib/supabase/admin";
import StatusBadge from "@/components/StatusBadge";
import DisputeControls from "@/components/admin/DisputeControls";
import type { Dispute, OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

type Row = Dispute & {
  order_items: OrderItem & {
    orders: { order_no: number };
    seller_profiles: { shop_name: string };
  };
};

// FR-ADM-08 — dispute management
export default async function AdminDisputesPage() {
  const db = createAdminClient();
  const { data } = await db
    .from("disputes")
    .select(
      "*, order_items!inner(product_title, qty, unit_price, orders:order_id(order_no), seller_profiles:seller_id(shop_name))"
    )
    .order("created_at", { ascending: false });

  const rows = (data as Row[] | null) ?? [];
  const open = rows.filter((d) => d.status === "open");
  const closed = rows.filter((d) => d.status !== "open");

  function Card({ d }: { d: Row }) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-stone-800">
            #{d.order_items.orders.order_no} · {d.order_items.product_title} —{" "}
            {d.order_items.seller_profiles.shop_name}
          </p>
          <StatusBadge status={d.status} />
        </div>
        <p className="mt-1 text-xs text-stone-500">
          {new Date(d.created_at).toLocaleString("en-IN")} · Type:{" "}
          <b className="capitalize">{d.type.replace("_", " ")}</b>
        </p>
        <p className="mt-2 text-stone-700">{d.description}</p>
        {d.photos?.length > 0 && (
          <div className="mt-2 flex gap-2">
            {d.photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p} alt="" className="h-20 w-20 rounded-lg border object-cover" />
            ))}
          </div>
        )}
        {d.status === "open" ? (
          <DisputeControls disputeId={d.id} />
        ) : (
          <p className="mt-2 text-xs text-stone-500">
            Resolution: <b>{d.resolution}</b>
            {d.refund_amount != null && ` · ₹${d.refund_amount}`}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-xl font-bold text-stone-900">
          Open disputes {open.length > 0 && `(${open.length})`}
        </h1>
        {open.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">No open disputes 🎉</p>
        ) : (
          <div className="mt-3 space-y-3">
            {open.map((d) => (
              <Card key={d.id} d={d} />
            ))}
          </div>
        )}
      </section>
      {closed.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-stone-900">Resolved</h2>
          <div className="mt-3 space-y-3">
            {closed.map((d) => (
              <Card key={d.id} d={d} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
