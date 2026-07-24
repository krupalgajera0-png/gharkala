import { createAdminClient } from "@/lib/supabase/admin";
import StatusBadge from "@/components/StatusBadge";
import ReviewButtons from "@/components/admin/ReviewButtons";
import { reviewSeller } from "@/app/admin/actions";
import type { SellerProfile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminSellersPage() {
  const db = createAdminClient();
  const { data: sellers } = await db
    .from("seller_profiles")
    .select("*, profiles!seller_profiles_user_id_fkey(mobile, name)")
    .order("created_at", { ascending: false });

  const rows = (sellers as (SellerProfile & {
    profiles: { mobile: string | null; name: string | null };
  })[] | null) ?? [];

  const pending = rows.filter((s) => s.status === "pending");
  const others = rows.filter((s) => s.status !== "pending");

  function SellerCard({ s }: { s: (typeof rows)[number] }) {
    async function decide(decision: string, reason?: string) {
      "use server";
      const map: Record<string, "approved" | "rejected" | "suspended" | "pending"> = {
        __approve__: "approved",
        __reject__: "rejected",
        suspend: "suspended",
        reinstate: "approved",
      };
      return reviewSeller(s.id, map[decision] ?? "pending", reason);
    }

    return (
      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-stone-800">{s.shop_name}</p>
            <p className="text-xs text-stone-500">
              {s.profiles?.name ?? "—"} · {s.profiles?.mobile ?? "—"} · {s.area}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              📍 {s.address} {/* private — admin only */}
            </p>
            {s.category_interest && (
              <p className="text-xs text-stone-500">Category: {s.category_interest}</p>
            )}
            {s.bio && <p className="mt-1 text-sm text-stone-600">{s.bio}</p>}
          </div>
          <StatusBadge status={s.status} />
        </div>

        {s.sample_photos?.length > 0 && (
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {s.sample_photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p} alt="" className="h-20 w-20 rounded-lg border border-stone-200 object-cover" />
            ))}
          </div>
        )}

        {s.status === "pending" && <ReviewButtons onDecide={decide} />}
        {s.status === "approved" && (
          <ReviewButtons
            approveLabel="Keep approved"
            rejectLabel="Suspend"
            onDecide={async (d, r) => {
              "use server";
              return reviewSeller(s.id, d === "__reject__" ? "suspended" : "approved", r);
            }}
          />
        )}
        {(s.status === "rejected" || s.status === "suspended") && (
          <ReviewButtons
            approveLabel="Approve / reinstate"
            rejectLabel="Keep blocked"
            onDecide={async (d, r) => {
              "use server";
              return reviewSeller(s.id, d === "__approve__" ? "approved" : s.status, r);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-xl font-bold text-stone-900">
          Pending applications {pending.length > 0 && `(${pending.length})`}
        </h1>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-stone-500">Queue is empty 🎉</p>
        ) : (
          <div className="mt-3 space-y-3">
            {pending.map((s) => (
              <SellerCard key={s.id} s={s} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-stone-900">All sellers</h2>
        <div className="mt-3 space-y-3">
          {others.map((s) => (
            <SellerCard key={s.id} s={s} />
          ))}
        </div>
      </section>
    </div>
  );
}
