"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import PhotoUploader from "@/components/PhotoUploader";
import { saveProduct } from "@/app/seller/actions";
import type { Category, Product } from "@/lib/types";

export default function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product?: Product;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: product?.title ?? "",
    description: product?.description ?? "",
    categoryId: product?.category_id ?? categories[0]?.id ?? "",
    price: product?.price ? String(product.price) : "",
    stock: product?.stock != null ? String(product.stock) : "1",
    prepDays: product?.prep_days != null ? String(product.prep_days) : "2",
  });
  const [photos, setPhotos] = useState<string[]>(product?.photos ?? []);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await saveProduct({
      id: product?.id,
      title: form.title,
      description: form.description,
      categoryId: form.categoryId,
      photos,
      price: Number(form.price),
      stock: Number(form.stock),
      prepDays: Number(form.prepDays),
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    router.push("/seller/products");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-stone-700">
          Photos (1–6) *
        </label>
        <PhotoUploader photos={photos} onChange={setPhotos} />
      </div>

      <input
        required
        placeholder="Product title *"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
      />
      <textarea
        placeholder="Description — materials, size, care instructions…"
        rows={4}
        value={form.description}
        onChange={(e) => setForm({ ...form, description: e.target.value })}
        className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
      />
      <select
        value={form.categoryId}
        onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="mb-1 block text-xs text-stone-500">Price (₹) *</label>
          <input
            required
            inputMode="decimal"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d.]/g, "") })}
            className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-stone-500">Stock *</label>
          <input
            required
            inputMode="numeric"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value.replace(/\D/g, "") })}
            className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-stone-500">Days to make *</label>
          <input
            required
            inputMode="numeric"
            value={form.prepDays}
            onChange={(e) => setForm({ ...form, prepDays: e.target.value.replace(/\D/g, "") })}
            className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {product?.status === "live" && (
        <p className="rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-700">
          ⚠️ Changing price or photos will send this product back for
          re-approval (it will be hidden until approved again).
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <button
        disabled={loading}
        className="w-full rounded-xl bg-amber-600 py-4 text-lg font-bold text-white shadow hover:bg-amber-700 disabled:opacity-50"
      >
        {loading ? "Saving…" : product ? "Save changes" : "Submit for approval"}
      </button>
    </form>
  );
}
