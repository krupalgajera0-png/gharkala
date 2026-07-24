"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveDispute } from "@/app/admin/actions";

export default function DisputeControls({ disputeId }: { disputeId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"none" | "partial">("none");
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  function run(
    resolution: "refund_full" | "refund_partial" | "replacement" | "rejected",
    refundAmount?: number
  ) {
    start(async () => {
      const res = await resolveDispute(disputeId, resolution, refundAmount);
      if (res?.error) setMsg(res.error);
      else {
        setMsg(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-2">
      {mode === "none" ? (
        <div className="flex flex-wrap gap-1.5">
          <button
            disabled={pending}
            onClick={() => run("refund_full")}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            Full refund
          </button>
          <button
            disabled={pending}
            onClick={() => setMode("partial")}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600"
          >
            Partial refund
          </button>
          <button
            disabled={pending}
            onClick={() => run("replacement")}
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            Replacement
          </button>
          <button
            disabled={pending}
            onClick={() => run("rejected")}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-600"
          >
            Reject claim
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            autoFocus
            inputMode="decimal"
            placeholder="₹ amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            className="w-24 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
          />
          <button
            disabled={pending || !amount}
            onClick={() => run("refund_partial", Number(amount))}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            Confirm
          </button>
          <button onClick={() => setMode("none")} className="text-xs text-stone-500">
            Back
          </button>
        </div>
      )}
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}
