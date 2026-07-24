"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCart } from "@/lib/cart";
import { formatINR } from "@/lib/commission";
import { placeOrder } from "./actions";
import { createClient } from "@/lib/supabase/client";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export default function CheckoutPage() {
  const { items, subtotal, clear } = useCart();
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    area: "",
    pincode: "",
    deliveryNote: "",
    paymentMode: "cod" as "cod" | "online",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setLoggedIn(!!data.user));
  }, []);

  useEffect(() => {
    if (loggedIn === false)
      router.push("/login?next=/checkout");
  }, [loggedIn, router]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-stone-500">
        Your cart is empty.
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await placeOrder({
      lines: items.map((i) => ({ productId: i.productId, qty: i.qty })),
      ...form,
    });

    if (!res.ok) {
      setError(res.error);
      setLoading(false);
      return;
    }

    if (res.payment) {
      // Online — open Razorpay checkout
      if (!window.Razorpay) {
        setError("Payment library failed to load. Please retry.");
        setLoading(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: res.payment.keyId,
        amount: res.payment.amount,
        currency: "INR",
        name: "gharkala",
        description: `Order #${res.orderNo}`,
        order_id: res.payment.razorpayOrderId,
        prefill: { name: form.name, contact: "+91" + form.phone },
        theme: { color: "#d97706" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verify = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...response, orderId: res.orderId }),
          });
          if (verify.ok) {
            clear();
            router.push(`/orders/${res.orderId}?placed=1`);
          } else {
            setError("Payment verification failed. Contact support if amount was deducted.");
            setLoading(false);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      });
      rzp.open();
      return;
    }

    // COD — done
    clear();
    router.push(`/orders/${res.orderId}?placed=1`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <h1 className="text-2xl font-bold text-stone-900">Checkout</h1>

      <form onSubmit={submit} className="mt-6 space-y-5">
        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 className="font-semibold text-stone-800">Delivery address (Surat only)</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
            />
            <input
              required
              placeholder="Phone (10 digits)"
              inputMode="numeric"
              maxLength={10}
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })
              }
              className="rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
            />
            <textarea
              required
              placeholder="House no, building, street…"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500 sm:col-span-2"
              rows={2}
            />
            <input
              placeholder="Area (e.g., Adajan, Vesu)"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
              className="rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
            />
            <input
              required
              placeholder="Pincode"
              inputMode="numeric"
              maxLength={6}
              value={form.pincode}
              onChange={(e) =>
                setForm({ ...form, pincode: e.target.value.replace(/\D/g, "") })
              }
              className="rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500"
            />
            <input
              placeholder="Delivery note (optional)"
              value={form.deliveryNote}
              onChange={(e) => setForm({ ...form, deliveryNote: e.target.value })}
              className="rounded-lg border border-stone-300 px-3 py-2.5 outline-none focus:ring-2 focus:ring-amber-500 sm:col-span-2"
            />
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <h2 className="font-semibold text-stone-800">Payment</h2>
          <div className="mt-3 space-y-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 p-3 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50">
              <input
                type="radio"
                name="pay"
                checked={form.paymentMode === "cod"}
                onChange={() => setForm({ ...form, paymentMode: "cod" })}
              />
              <div>
                <p className="font-medium">Cash on Delivery</p>
                <p className="text-xs text-stone-500">Pay in cash when your order arrives</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 p-3 has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50">
              <input
                type="radio"
                name="pay"
                checked={form.paymentMode === "online"}
                onChange={() => setForm({ ...form, paymentMode: "online" })}
              />
              <div>
                <p className="font-medium">Pay Online</p>
                <p className="text-xs text-stone-500">UPI, cards, net-banking via Razorpay</p>
              </div>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-stone-600">
              Items ({items.reduce((s, i) => s + i.qty, 0)})
            </span>
            <span className="font-semibold">{formatINR(subtotal)}</span>
          </div>
          <p className="mt-1 text-xs text-stone-400">
            + delivery fee (free above threshold — final amount shown on order)
          </p>
        </section>

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        <button
          disabled={loading || loggedIn === null}
          className="w-full rounded-xl bg-amber-600 py-4 text-lg font-bold text-white shadow hover:bg-amber-700 disabled:opacity-50"
        >
          {loading
            ? "Placing order…"
            : form.paymentMode === "cod"
              ? "Place order (COD)"
              : "Pay & place order"}
        </button>
      </form>
    </div>
  );
}
