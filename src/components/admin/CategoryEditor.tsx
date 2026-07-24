"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCategory } from "@/app/admin/actions";
import type { Category } from "@/lib/types";

export default function CategoryEditor({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [override, setOverride] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  function slugify(s: string) {
    return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <h2 className="font-bold text-stone-800">Categories</h2>
      <div className="mt-3 space-y-2">
        {categories.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 px-3 py-2 text-sm"
          >
            <span className={c.active ? "" : "text-stone-400 line-through"}>
              {c.name}
              {c.commission_override != null && (
                <span className="ml-2 text-xs text-amber-700">
                  commission {c.commission_override}%
                </span>
              )}
            </span>
            <button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await saveCategory({
                    id: c.id,
                    name: c.name,
                    slug: c.slug,
                    commission_override: c.commission_override,
                    active: !c.active,
                  });
                  router.refresh();
                })
              }
              className="text-xs text-stone-500 underline"
            >
              {c.active ? "Disable" : "Enable"}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="flex-1">
          <label className="block text-xs text-stone-500">New category name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-stone-500">Commission % (optional)</label>
          <input
            inputMode="decimal"
            value={override}
            onChange={(e) => setOverride(e.target.value.replace(/[^\d.]/g, ""))}
            className="mt-1 w-24 rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={pending || !name.trim()}
          onClick={() =>
            start(async () => {
              const res = await saveCategory({
                name,
                slug: slugify(name),
                commission_override: override ? Number(override) : null,
                active: true,
              });
              setMsg(res.error ?? null);
              if (!res.error) {
                setName("");
                setOverride("");
                router.refresh();
              }
            })
          }
          className="rounded-lg bg-stone-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Add
        </button>
      </div>
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}
