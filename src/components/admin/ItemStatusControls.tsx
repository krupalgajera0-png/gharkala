"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adminSetItemStatus, refundOrderItem } from "@/app/admin/actions";

const NEXT: Record<string, { to: string; label: string; cls: string }[]> = {
  placed: [
    { to: "accepted", label: "Force accept", cls: "bg-indigo-600" },
    { to: "cancelled", label: "Cancel", cls: "bg-stone-500" },
  ],
  accepted: [
    { to: "ready", label: "Mark ready", cls: "bg-purple-600" },
    { to: "cancelled", label: "Cancel", cls: "bg-stone-500" },
  ],
  ready: [
    { to: "out_for_delivery", label: "🛵 Out for delivery", cls: "bg-orange-600" },
    { to: "cancelled", label: "Cancel", cls: "bg-stone-500" },
  ],
  out_for_delivery: [
    { to: "delivered", label: "✓ Delivered", cls: "bg-emerald-600" },
    { to: "cancelled", label: "Cancel", cls: "bg-stone-500" },
  ],
  delivered: [{ to: "refund", label: "↩ Refund", cls: "bg-red-600" }],
};

export default function ItemStatusControls({
  itemId,
  status,
}: {
  itemId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const options = NEXT[status] ?? [];
  if (!options.length) return null;

  function run(to: string) {
    start(async () => {
      const res =
        to === "refund"
          ? await refundOrderItem(itemId)
          : await adminSetItemStatus(
              itemId,
              to as "accepted" | "ready" | "out_for_delivery" | "delivered" | "cancelled"
            );
      if (res?.error) setMsg(res.error);
      else {
        setMsg(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.to}
            disabled={pending}
            onClick={() => run(o.to)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${o.cls}`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}
