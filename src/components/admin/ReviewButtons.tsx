"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Generic approve / reject (with reason) buttons for admin queues.
 * `onDecide(decision, reason)` is a server action passed from the page.
 */
export default function ReviewButtons({
  approveLabel = "Approve",
  rejectLabel = "Reject",
  extra,
  onDecide,
}: {
  approveLabel?: string;
  rejectLabel?: string;
  extra?: { label: string; decision: string; needsReason?: boolean }[];
  onDecide: (
    decision: string,
    reason?: string
  ) => Promise<{ error?: string; ok?: boolean }>;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  function run(decision: string, r?: string) {
    start(async () => {
      const res = await onDecide(decision, r);
      if (res?.error) setMsg(res.error);
      else {
        setMsg(null);
        setReasonFor(null);
        setReason("");
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-2">
      {reasonFor ? (
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-2">
          <input
            autoFocus
            placeholder="Reason (shown to the seller/customer)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <div className="mt-2 flex gap-2">
            <button
              disabled={pending || !reason.trim()}
              onClick={() => run(reasonFor, reason)}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Confirm
            </button>
            <button
              onClick={() => setReasonFor(null)}
              className="rounded-lg px-3 py-1.5 text-xs text-stone-500"
            >
              Back
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            disabled={pending}
            onClick={() => run("__approve__")}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {approveLabel}
          </button>
          <button
            disabled={pending}
            onClick={() => setReasonFor("__reject__")}
            className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {rejectLabel}
          </button>
          {extra?.map((e) => (
            <button
              key={e.decision}
              disabled={pending}
              onClick={() => (e.needsReason ? setReasonFor(e.decision) : run(e.decision))}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 disabled:opacity-50"
            >
              {e.label}
            </button>
          ))}
        </div>
      )}
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}
