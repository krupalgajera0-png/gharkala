"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSettings } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";

export default function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState({
    commission_default: String(settings.commission_default),
    delivery_fee: String(settings.delivery_fee),
    free_delivery_above: String(settings.free_delivery_above),
    serviceable_pincodes: settings.serviceable_pincodes.join(", "),
    accept_window_hrs: String(settings.accept_window_hrs),
    cod_max_value: String(settings.cod_max_value),
  });
  const [msg, setMsg] = useState<string | null>(null);

  const fields: [keyof typeof form, string, string][] = [
    ["commission_default", "Default commission (%)", "FR-PAY-06 — used unless category/seller override exists"],
    ["delivery_fee", "Delivery fee (₹)", "FR-PAY-05 — flat fee per order"],
    ["free_delivery_above", "Free delivery above (₹)", "Cart value threshold"],
    ["accept_window_hrs", "Seller accept window (hours)", "FR-ORD-05 — auto-cancel after this"],
    ["cod_max_value", "COD max order value (₹)", "FR-PAY-08 — COD disabled above this"],
  ];

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="font-bold text-stone-800">Platform settings</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {fields.map(([key, label, hint]) => (
          <div key={key}>
            <label className="block text-sm font-medium text-stone-700">{label}</label>
            <input
              inputMode="decimal"
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
            <p className="mt-0.5 text-xs text-stone-400">{hint}</p>
          </div>
        ))}
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium text-stone-700">
            Serviceable pincodes (comma-separated)
          </label>
          <textarea
            rows={3}
            value={form.serviceable_pincodes}
            onChange={(e) => setForm({ ...form, serviceable_pincodes: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await saveSettings({
              commission_default: Number(form.commission_default),
              delivery_fee: Number(form.delivery_fee),
              free_delivery_above: Number(form.free_delivery_above),
              serviceable_pincodes: form.serviceable_pincodes,
              accept_window_hrs: Number(form.accept_window_hrs),
              cod_max_value: Number(form.cod_max_value),
            });
            setMsg(res.error ?? "Saved ✓");
            if (!res.error) router.refresh();
          })
        }
        className="mt-4 rounded-xl bg-stone-800 px-6 py-3 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save settings"}
      </button>
      {msg && (
        <p className={`mt-2 text-sm ${msg.includes("✓") ? "text-emerald-600" : "text-red-600"}`}>
          {msg}
        </p>
      )}
    </div>
  );
}
