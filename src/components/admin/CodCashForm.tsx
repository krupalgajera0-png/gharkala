"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { recordCodCash } from "@/app/admin/actions";

export default function CodCashForm({
  orderId,
  total,
  received,
}: {
  orderId: string;
  total: number;
  received: number | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [amount, setAmount] = useState(String(received ?? total));

  if (received != null)
    return (
      <p className="text-xs font-semibold text-emerald-700">
        💵 Cash collected: ₹{received}
      </p>
    );

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-stone-500">💵 COD cash:</span>
      <input
        inputMode="decimal"
        value={amount}
        onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
        className="w-20 rounded border border-stone-300 px-2 py-1 text-xs"
      />
      <button
        disabled={pending || !amount}
        onClick={() =>
          start(async () => {
            await recordCodCash(orderId, Number(amount));
            router.refresh();
          })
        }
        className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
      >
        Record
      </button>
    </div>
  );
}
