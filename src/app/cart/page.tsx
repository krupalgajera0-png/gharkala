"use client";
import Link from "next/link";
import { useCart } from "@/lib/cart";
import { formatINR } from "@/lib/commission";

export default function CartPage() {
  const { items, setQty, remove, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-5xl">🛒</p>
        <h1 className="mt-4 text-xl font-bold text-stone-800">Your cart is empty</h1>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-xl bg-amber-600 px-6 py-3 font-semibold text-white hover:bg-amber-700"
        >
          Browse products
        </Link>
      </div>
    );
  }

  // group items by seller for display (FR-PAY-01)
  const bySeller = items.reduce<Record<string, typeof items>>((acc, i) => {
    (acc[i.shopName] ??= []).push(i);
    return acc;
  }, {});

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Your cart</h1>

      <div className="mt-6 space-y-6">
        {Object.entries(bySeller).map(([shop, shopItems]) => (
          <div key={shop} className="rounded-xl border border-stone-200 bg-white p-4">
            <p className="text-sm font-semibold text-amber-700">🏠 {shop}</p>
            <div className="mt-3 space-y-4">
              {shopItems.map((i) => (
                <div key={i.productId} className="flex gap-3">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                    {i.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={i.photo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl">🎨</div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-stone-800 line-clamp-2">{i.title}</p>
                    <p className="mt-0.5 text-sm font-bold">{formatINR(i.price)}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <div className="flex items-center rounded-lg border border-stone-300 text-sm">
                        <button onClick={() => setQty(i.productId, i.qty - 1)} className="px-2.5 py-1 font-bold">−</button>
                        <span className="w-6 text-center">{i.qty}</span>
                        <button onClick={() => setQty(i.productId, i.qty + 1)} className="px-2.5 py-1 font-bold">+</button>
                      </div>
                      <button
                        onClick={() => remove(i.productId)}
                        className="text-xs text-red-500 underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-semibold">{formatINR(i.price * i.qty)}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-xl border border-stone-200 bg-white p-4">
        <div className="flex justify-between text-sm">
          <span className="text-stone-600">Subtotal</span>
          <span className="font-semibold">{formatINR(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-stone-400">
          Delivery fee calculated at checkout
        </p>
        <Link
          href="/checkout"
          className="mt-4 block w-full rounded-xl bg-amber-600 py-3.5 text-center font-semibold text-white shadow hover:bg-amber-700"
        >
          Proceed to checkout
        </Link>
      </div>
    </div>
  );
}
