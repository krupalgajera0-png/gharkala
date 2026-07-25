import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import ProductCard from "@/components/ProductCard";
import HeroSlider from "@/components/HeroSlider";
import type { Category, Product } from "@/lib/types";

export const revalidate = 60;

const CATEGORY_ART: Record<string, string> = {
  "home-decor": "🏺",
  jewellery: "💍",
  jewelry: "💍",
  candles: "🕯️",
  crochet: "🧶",
  gifts: "🎁",
  art: "🎨",
  pottery: "🫖",
  clothing: "👗",
  accessories: "👜",
  stationery: "✉️",
  toys: "🧸",
};

function categoryArt(slug: string) {
  const key = Object.keys(CATEGORY_ART).find((k) => slug.includes(k));
  return key ? CATEGORY_ART[key] : "🪔";
}

const SERVICES = [
  {
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" strokeLinejoin="round" />
        <circle cx="7" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </svg>
    ),
    title: "Local delivery",
    text: "Doorstep delivery across Surat, free above ₹499",
  },
  {
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3Z" strokeLinejoin="round" />
        <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: "Verified homemade",
    text: "Every maker and product approved by our team",
  },
  {
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18" />
      </svg>
    ),
    title: "Easy payments",
    text: "Pay online with Razorpay or cash on delivery",
  },
  {
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M12 21s-7.5-4.8-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12c-2 4.2-9.5 9-9.5 9Z" strokeLinejoin="round" />
      </svg>
    ),
    title: "Made with love",
    text: "Small-batch pieces from Surat's home-makers",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "The crochet toys I ordered were softer and prettier than anything in the shops. You can feel the care in every stitch.",
    name: "Priya M.",
    area: "Adajan, Surat",
  },
  {
    quote:
      "Ordered candles for Diwali gifting — beautifully packed and delivered in two days. Loved supporting a local maker.",
    name: "Kinjal S.",
    area: "Vesu, Surat",
  },
  {
    quote:
      "As a seller, gharkala gave my little home studio a real audience. The verification badge makes customers trust us.",
    name: "Rekha B.",
    area: "Katargam, Surat",
  },
];

export default async function HomePage() {
  const db = createAdminClient();

  const [{ data: categories }, { data: featured }, { data: latest }] =
    await Promise.all([
      db.from("categories").select("*").eq("active", true).order("sort_order"),
      db
        .from("products")
        .select("*, seller_profiles!inner(id, shop_name, area, rating_avg, vacation_mode, status)")
        .eq("status", "live")
        .eq("featured", true)
        .eq("seller_profiles.vacation_mode", false)
        .eq("seller_profiles.status", "approved")
        .limit(8),
      db
        .from("products")
        .select("*, seller_profiles!inner(id, shop_name, area, rating_avg, vacation_mode, status)")
        .eq("status", "live")
        .eq("seller_profiles.vacation_mode", false)
        .eq("seller_profiles.status", "approved")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const cats = (categories as Category[]) ?? [];

  return (
    <div>
      <HeroSlider />

      {/* Services / USP row */}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div key={s.title} className="flex flex-col items-center gap-3 text-center">
              <span className="text-brand-500">{s.icon}</span>
              <div>
                <h3 className="font-display text-base text-ink">{s.title}</h3>
                <p className="mt-1 text-[13px] text-ink-faint">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      {cats.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 text-center">
          <p className="section-eyebrow">Browse the collections</p>
          <h2 className="section-title">Shop by category</h2>
          <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
            {cats.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="group flex flex-col items-center gap-4"
              >
                <span className="flex aspect-square w-full items-center justify-center rounded-full bg-mist text-5xl transition-all duration-300 group-hover:bg-brand-50 group-hover:shadow-lg sm:text-6xl">
                  {categoryArt(c.slug)}
                </span>
                <span className="text-[13px] font-semibold uppercase tracking-[0.15em] text-ink transition-colors group-hover:text-brand-500">
                  {c.name}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured products */}
      {featured && featured.length > 0 && (
        <section className="bg-mist">
          <div className="mx-auto max-w-7xl px-4 py-16 text-center">
            <p className="section-eyebrow">Handpicked for you</p>
            <h2 className="section-title">Featured products</h2>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 text-left sm:grid-cols-3 lg:grid-cols-4">
              {(featured as Product[]).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <Link href="/products" className="btn-dark mt-12">
              View all products
            </Link>
          </div>
        </section>
      )}

      {/* Promo banners */}
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-16 lg:grid-cols-2">
        <div className="flex min-h-[300px] flex-col items-start justify-center bg-gradient-to-br from-[#f6ede4] to-[#eeddca] p-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-ink-soft">
            The festive edit
          </p>
          <h3 className="mt-3 font-display text-3xl text-ink">
            Diyas, candles &amp; décor for every celebration
          </h3>
          <Link href="/products?category=candles" className="btn-dark mt-6">
            Shop festive
          </Link>
        </div>
        <div className="flex min-h-[300px] flex-col items-start justify-center bg-gradient-to-br from-[#09463e] to-[#107464] p-10 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-brand-200">
            Are you a home-maker?
          </p>
          <h3 className="mt-3 font-display text-3xl">
            Turn your craft into a business — sell on gharkala
          </h3>
          <Link href="/seller/apply" className="btn-white mt-6">
            Apply as a seller
          </Link>
        </div>
      </section>

      {/* New arrivals */}
      <section className="mx-auto max-w-7xl px-4 pb-16 text-center">
        <p className="section-eyebrow">Fresh from Surat&apos;s homes</p>
        <h2 className="section-title">New arrivals</h2>
        {latest && latest.length > 0 ? (
          <>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 text-left sm:grid-cols-3 lg:grid-cols-4">
              {(latest as Product[]).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <Link href="/products?sort=newest" className="btn-light mt-12">
              See everything new
            </Link>
          </>
        ) : (
          <p className="mx-auto mt-10 max-w-lg border border-dashed border-line bg-mist p-10 text-sm text-ink-faint">
            No products yet — our first makers are being onboarded. Check back
            soon!
          </p>
        )}
      </section>

      {/* Testimonials */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center">
          <p className="section-eyebrow text-brand-300">What people say</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl">
            Loved by customers &amp; makers
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="flex flex-col items-center gap-5">
                <span className="text-brand-300" aria-hidden>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M10 7H6a3 3 0 0 0-3 3v7h7v-7H6.5A2.5 2.5 0 0 1 9 7.5V7h1Zm11 0h-4a3 3 0 0 0-3 3v7h7v-7h-3.5a2.5 2.5 0 0 1 2.5-2.5V7h1Z" />
                  </svg>
                </span>
                <blockquote className="text-[15px] leading-relaxed text-stone-300">
                  “{t.quote}”
                </blockquote>
                <figcaption>
                  <p className="font-display text-base">{t.name}</p>
                  <p className="mt-0.5 text-xs uppercase tracking-[0.2em] text-stone-500">
                    {t.area}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Story strip */}
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <p className="section-eyebrow">Our promise</p>
        <h2 className="section-title">Every piece has a home behind it</h2>
        <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
          gharkala is a curated marketplace from Surat, Gujarat. We visit,
          verify and approve every seller — so when you buy a candle, a piece
          of jewellery or a crocheted keepsake, you know it was genuinely made
          in a local home, with skill and care.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/products" className="btn-dark">Start shopping</Link>
          <Link href="/seller/apply" className="btn-light">Sell your craft</Link>
        </div>
      </section>
    </div>
  );
}
