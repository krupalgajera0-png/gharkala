"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveUpiId } from "@/app/seller/actions";

export default function UpiForm({ upiId }: { upiId: string | null }) {
  const [value, setValue] = useState(upiId ?? "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <p className="text-sm font-semibold text-stone-800">
        Your UPI ID (payouts are sent here)
      </p>
      <div className="mt-2 flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g., 98XXXXXXXX@upi"
          className="flex-1 rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <button
          disabled={pending || value === (upiId ?? "")}
          onClick={() =>
            start(async () => {
              const res = await saveUpiId(value);
              setMsg(res.error ?? "Saved ✓");
              if (!res.error) router.refresh();
            })
          }
          className="rounded-lg bg-amber-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
        >
          Save
        </button>
      </div>
      {msg && (
        <p className={`mt-1 text-xs ${msg.includes("✓") ? "text-emerald-600" : "text-red-600"}`}>
          {msg}
        </p>
      )}
    </div>
  );
}
