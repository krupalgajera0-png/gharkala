"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import type { CartItem } from "@/lib/types";

export default function AddToCart({ item }: { item: CartItem }) {
  const { add } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (item.stock === 0) {
    return (
      <button
        disabled
        className="w-full rounded-xl bg-stone-200 py-3.5 font-semibold text-stone-500"
      >
        Out of stock
      </button>
    );
  }

  return (
    <div className="flex gap-3">
      <div className="flex items-center rounded-xl border border-stone-300 bg-white">
        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-4 py-3 text-lg font-bold text-stone-600"
        >
          −
        </button>
        <span className="w-8 text-center font-semibold">{qty}</span>
        <button
          onClick={() => setQty((q) => Math.min(item.stock, q + 1))}
          className="px-4 py-3 text-lg font-bold text-stone-600"
        >
          +
        </button>
      </div>
      <button
        onClick={() => {
          add({ ...item, qty });
          setAdded(true);
          setTimeout(() => router.push("/cart"), 400);
        }}
        className="flex-1 rounded-xl bg-amber-600 py-3.5 font-semibold text-white shadow hover:bg-amber-700"
      >
        {added ? "✓ Added!" : "Add to cart"}
      </button>
    </div>
  );
}
