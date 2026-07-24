"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markPayoutPaid, withholdPayout } from "@/app/admin/actions";

export default function PayoutControls({ payoutId }: { payoutId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"none" | "pay" | "withhold">("none");
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  function run(fn: () => Promise<{ error?: string }>) {
    start(async () => {
      const res = await fn();
      if (res?.error) setMsg(res.error);
      else {
        setMsg(null);
        setMode("none");
        setValue("");
        router.refresh();
      }
    });
  }

  if (mode === "none")
    return (
      <div className="flex gap-1.5">
        <button
          onClick={() => setMode("pay")}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
        >
          Mark paid
        </button>
        <button
          onClick={() => setMode("withhold")}
          className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600"
        >
          Withhold
        </button>
      </div>
    );

  return (
    <div className="rounded-lg border border-stone-200 bg-stone-50 p-2">
      <input
        autoFocus
        placeholder={mode === "pay" ? "UPI transaction reference" : "Reason for withholding"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
      />
      <div className="mt-1.5 flex gap-1.5">
        <button
          disabled={pending || !value.trim()}
          onClick={() =>
            run(() =>
              mode === "pay" ? markPayoutPaid(payoutId, value) : withholdPayout(payoutId, value)
            )
          }
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${mode === "pay" ? "bg-emerald-600" : "bg-red-600"}`}
        >
          Confirm
        </button>
        <button onClick={() => setMode("none")} className="rounded-lg px-3 py-1.5 text-xs text-stone-500">
          Back
        </button>
      </div>
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}
