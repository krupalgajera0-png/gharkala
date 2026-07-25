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
        className="w-full bg-mist py-3.5 text-[13px] font-semibold uppercase tracking-[0.15em] text-ink-faint"
      >
        Out of stock
      </button>
    );
  }

  return (
    <div className="flex gap-3">
      <div className="flex items-center border border-line bg-white">
        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="px-4 py-3 text-lg text-ink-soft transition-colors hover:text-brand-500"
        >
          −
        </button>
        <span className="w-8 text-center font-semibold">{qty}</span>
        <button
          onClick={() => setQty((q) => Math.min(item.stock, q + 1))}
          className="px-4 py-3 text-lg text-ink-soft transition-colors hover:text-brand-500"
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
        className="flex-1 bg-ink py-3.5 text-[13px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-brand-500"
      >
        {added ? "✓ Added!" : "Add to cart"}
      </button>
    </div>
  );
}
