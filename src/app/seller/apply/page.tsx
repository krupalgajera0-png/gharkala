"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import PhotoUploader from "@/components/PhotoUploader";
import { applyAsSeller } from "@/app/seller/actions";

const CATEGORIES = [
  "Textile & Embroidery",
  "Jewelry & Accessories",
  "Festival & Pooja Decor",
  "Home Decor",
  "Candles & Soaps",
  "Crochet & Knitting",
  "Art & Gifting",
];

export default function SellerApplyPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [form, setForm] = useState({
    name: "",
    shopName: "",
    bio: "",
    area: "",
    address: "",
    categoryInterest: CATEGORIES[0],
  });
  const [samplePhotos, setSamplePhotos] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setLoggedIn(!!data.user));
  }, []);

  useEffect(() => {
    if (loggedIn === false) router.push("/login?next=/seller/apply");
  }, [loggedIn, router]);

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-5xl">🙏</p>
        <h1 className="mt-4 text-xl font-bold text-stone-800">
          Application submitted!
        </h1>
        <p className="mt-2 text-stone-600">
          We will review your shop and contact you soon. You can check your
          status on the Seller page.
        </p>
        <button
          onClick={() => router.push("/seller")}
          className="mt-6 rounded-xl bg-amber-600 px-6 py-3 font-semibold text-white"
        >
          Go to Seller page
        </button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await applyAsSeller({ ...form, samplePhotos });
    setLoading(false);
    if (res.error) setError(res.error);
    else setDone(true);
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Become a seller 🏠</h1>
      <p className="mt-1 text-sm text-stone-500">
        Sell your homemade products to all of Surat. We review every
        application to keep quality high.
      </p>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <input
          required
          placeholder="Your full name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <input
          required
          placeholder="Shop name (e.g., Riya's Craft Corner)"
          value={form.shopName}
          onChange={(e) => setForm({ ...form, shopName: e.target.value })}
          className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <textarea
          placeholder="Tell customers your story (shown on your shop page)"
          rows={3}
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <input
          required
          placeholder="Area in Surat (e.g., Adajan)"
          value={form.area}
          onChange={(e) => setForm({ ...form, area: e.target.value })}
          className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <textarea
          required
          placeholder="Full address (kept private — only Admin sees this for pickups)"
          rows={2}
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full rounded-lg border border-stone-300 px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <select
          value={form.categoryInterest}
          onChange={(e) => setForm({ ...form, categoryInterest: e.target.value })}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-3 outline-none focus:ring-2 focus:ring-amber-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <div>
          <p className="mb-2 text-sm font-medium text-stone-700">
            Sample photos of your products (up to 6)
          </p>
          <PhotoUploader photos={samplePhotos} onChange={setSamplePhotos} />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        <button
          disabled={loading || loggedIn === null}
          className="w-full rounded-xl bg-amber-600 py-4 text-lg font-bold text-white shadow hover:bg-amber-700 disabled:opacity-50"
        >
          {loading ? "Submitting…" : "Submit application"}
        </button>
      </form>
    </div>
  );
}
