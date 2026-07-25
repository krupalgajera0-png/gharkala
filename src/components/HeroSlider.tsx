"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const SLIDES = [
  {
    eyebrow: "Verified homemade · Surat",
    title: "Crafted in homes, made for yours",
    text: "Handpicked décor, jewellery and gifts from Surat's most talented home-makers.",
    cta: "Shop the collection",
    href: "/products",
    bg: "bg-gradient-to-br from-[#e9f4f2] via-[#f4f1ea] to-[#dcebe7]",
    art: "🪔",
  },
  {
    eyebrow: "New arrivals every week",
    title: "Candles, crochet & keepsakes",
    text: "Small-batch pieces you won't find anywhere else — every maker approved by us.",
    cta: "Explore new arrivals",
    href: "/products?sort=newest",
    bg: "bg-gradient-to-br from-[#f6ede4] via-[#f9f4ec] to-[#efe0d2]",
    art: "🧶",
  },
  {
    eyebrow: "From our city, with love",
    title: "Gifts that carry a story",
    text: "Support local artisans of Surat — delivered to your door, COD available.",
    cta: "Find a gift",
    href: "/products",
    bg: "bg-gradient-to-br from-[#ece9f4] via-[#f4f2f7] to-[#dfdaee]",
    art: "🎁",
  },
];

export default function HeroSlider() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, []);

  const slide = SLIDES[index];

  return (
    <section className={`relative overflow-hidden transition-colors duration-700 ${slide.bg}`}>
      <div
        key={index}
        className="mx-auto flex min-h-[440px] max-w-7xl flex-col items-center justify-center gap-6 px-4 py-16 text-center sm:min-h-[540px] lg:flex-row lg:justify-between lg:text-left"
      >
        <div className="max-w-2xl animate-hero-rise">
          <p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-brand-600">
            {slide.eyebrow}
          </p>
          <h1 className="mt-4 font-display text-4xl leading-tight text-ink sm:text-6xl">
            {slide.title}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-ink-soft lg:mx-0 sm:text-lg">
            {slide.text}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href={slide.href} className="btn-dark">
              {slide.cta}
            </Link>
            <Link href="/seller/apply" className="btn-light">
              Become a seller
            </Link>
          </div>
        </div>
        <div className="hidden select-none animate-hero-fade lg:block" aria-hidden>
          <div className="flex h-72 w-72 items-center justify-center rounded-full border border-ink/10 bg-white/50 text-[120px] shadow-inner backdrop-blur-sm">
            {slide.art}
          </div>
        </div>
      </div>

      {/* Dots */}
      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2.5">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === index ? "w-7 bg-ink" : "w-2 bg-ink/25 hover:bg-ink/50"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
