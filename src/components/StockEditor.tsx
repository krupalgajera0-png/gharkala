"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateStock } from "@/app/seller/actions";

export default function StockEditor({
  productId,
  stock,
}: {
  productId: string;
  stock: number;
}) {
  const [value, setValue] = useState(stock);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <span className="flex items-center gap-1 text-xs text-stone-600">
      Stock:
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => setValue(Math.max(0, Number(e.target.value)))}
        className="w-14 rounded border border-stone-300 px-1.5 py-0.5"
      />
      {value !== stock && (
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              await updateStock(productId, value);
              router.refresh();
            })
          }
          className="rounded bg-emerald-600 px-2 py-0.5 font-semibold text-white disabled:opacity-50"
        >
          Save
        </button>
      )}
    </span>
  );
}
