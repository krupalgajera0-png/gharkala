"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelOrderItem, submitReview, raiseDispute } from "@/app/orders/actions";
import type { OrderItem } from "@/lib/types";

export default function OrderItemActions({
  item,
  hasReview,
}: {
  item: OrderItem;
  hasReview: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"none" | "review" | "dispute">("none");
  const [stars, setStars] = useState(5);
  const [text, setText] = useState("");
  const [dtype, setDtype] = useState<"damaged" | "wrong_item" | "quality" | "other">("damaged");
  const [msg, setMsg] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const within48h =
    item.delivered_at &&
    now - new Date(item.delivered_at).getTime() <= 48 * 3600 * 1000;

  function run(fn: () => Promise<{ error?: string; ok?: boolean }>) {
    start(async () => {
      const res = await fn();
      if (res.error) setMsg(res.error);
      else {
        setMsg(null);
        setMode("none");
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-2">
        {item.item_status === "placed" && (
          <button
            disabled={pending}
            onClick={() => run(() => cancelOrderItem(item.id))}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            Cancel item
          </button>
        )}
        {item.item_status === "delivered" && !hasReview && (
          <button
            onClick={() => setMode(mode === "review" ? "none" : "review")}
            className="rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50"
          >
            ★ Write review
          </button>
        )}
        {item.item_status === "delivered" && within48h && (
          <button
            onClick={() => setMode(mode === "dispute" ? "none" : "dispute")}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
          >
            Report an issue
          </button>
        )}
      </div>

      {mode === "review" && (
        <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
          <div className="flex gap-1 text-2xl">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => setStars(s)}
                className={s <= stars ? "text-amber-500" : "text-stone-300"}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your experience (optional)"
            rows={2}
            className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            disabled={pending}
            onClick={() => run(() => submitReview({ orderItemId: item.id, stars, text }))}
            className="mt-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Submit review
          </button>
        </div>
      )}

      {mode === "dispute" && (
        <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
          <select
            value={dtype}
            onChange={(e) => setDtype(e.target.value as typeof dtype)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          >
            <option value="damaged">Item damaged</option>
            <option value="wrong_item">Wrong item received</option>
            <option value="quality">Quality issue</option>
            <option value="other">Other</option>
          </select>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe the problem…"
            rows={2}
            className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            disabled={pending}
            onClick={() =>
              run(() => raiseDispute({ orderItemId: item.id, type: dtype, description: text }))
            }
            className="mt-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Submit issue
          </button>
        </div>
      )}

      {msg && <p className="mt-2 text-xs text-red-600">{msg}</p>}
    </div>
  );
}
