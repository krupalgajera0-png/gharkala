"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { acceptOrderItem, rejectOrderItem, markReady } from "@/app/seller/actions";

export default function SellerOrderActions({
  itemId,
  status,
}: {
  itemId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  function run(fn: () => Promise<{ error?: string }>) {
    start(async () => {
      const res = await fn();
      if (res.error) setMsg(res.error);
      else {
        setMsg(null);
        setRejecting(false);
        router.refresh();
      }
    });
  }

  if (status === "placed") {
    return (
      <div className="mt-3">
        {!rejecting ? (
          <div className="flex gap-2">
            <button
              disabled={pending}
              onClick={() => run(() => acceptOrderItem(itemId))}
              className="flex-1 rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              ✓ Accept order
            </button>
            <button
              disabled={pending}
              onClick={() => setRejecting(true)}
              className="rounded-xl border border-red-300 px-4 py-3 font-semibold text-red-600 hover:bg-red-50"
            >
              Reject
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <input
              autoFocus
              placeholder="Reason (e.g., out of material)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <div className="mt-2 flex gap-2">
              <button
                disabled={pending || !reason.trim()}
                onClick={() => run(() => rejectOrderItem(itemId, reason))}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Confirm reject
              </button>
              <button
                onClick={() => setRejecting(false)}
                className="rounded-lg px-4 py-2 text-sm text-stone-500"
              >
                Back
              </button>
            </div>
          </div>
        )}
        {msg && <p className="mt-2 text-xs text-red-600">{msg}</p>}
      </div>
    );
  }

  if (status === "accepted") {
    return (
      <div className="mt-3">
        <button
          disabled={pending}
          onClick={() => run(() => markReady(itemId))}
          className="w-full rounded-xl bg-purple-600 py-3 font-bold text-white hover:bg-purple-700 disabled:opacity-50"
        >
          📦 Mark as Ready for pickup
        </button>
        {msg && <p className="mt-2 text-xs text-red-600">{msg}</p>}
      </div>
    );
  }

  return null;
}
