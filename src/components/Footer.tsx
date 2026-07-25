import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-20 bg-ink text-stone-300">
      {/* Newsletter strip */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-12 text-center lg:flex-row lg:justify-between lg:text-left">
          <div>
            <h3 className="text-2xl text-white">Stay in the loop</h3>
            <p className="mt-1 text-sm text-stone-400">
              New makers, fresh collections and offers from Surat&apos;s homes —
              straight to your inbox.
            </p>
          </div>
          <form className="flex w-full max-w-md">
            <input
              type="email"
              required
              placeholder="Your email address"
              className="w-full border border-white/20 bg-transparent px-4 py-3 text-sm text-white placeholder:text-stone-500 focus:border-brand-300 focus:outline-none"
            />
            <button className="shrink-0 bg-brand-500 px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.15em] text-white transition-colors hover:bg-brand-400">
              Subscribe
            </button>
          </form>
        </div>
      </div>

      {/* Link columns */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="font-display text-2xl text-white">
            ghar<span className="text-brand-300">kala</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-400">
            A curated marketplace for verified homemade products — handcrafted
            décor, jewellery, candles, crochet and gifts made by home-based
            makers of Surat, Gujarat.
          </p>
          <p className="mt-4 text-sm text-stone-400">
            Surat, Gujarat, India
          </p>
        </div>

        <div>
          <h4 className="text-[13px] font-semibold uppercase tracking-[0.2em] text-white">
            Shop
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/products" className="transition-colors hover:text-brand-300">All products</Link></li>
            <li><Link href="/products?sort=newest" className="transition-colors hover:text-brand-300">New arrivals</Link></li>
            <li><Link href="/products?sort=rating" className="transition-colors hover:text-brand-300">Best rated</Link></li>
            <li><Link href="/cart" className="transition-colors hover:text-brand-300">Your cart</Link></li>
            <li><Link href="/orders" className="transition-colors hover:text-brand-300">Track orders</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[13px] font-semibold uppercase tracking-[0.2em] text-white">
            Sell with us
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/seller/apply" className="transition-colors hover:text-brand-300">Become a seller</Link></li>
            <li><Link href="/seller" className="transition-colors hover:text-brand-300">Seller dashboard</Link></li>
            <li><Link href="/login" className="transition-colors hover:text-brand-300">Login / Sign up</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[13px] font-semibold uppercase tracking-[0.2em] text-white">
            Information
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/terms" className="transition-colors hover:text-brand-300">Terms of service</Link></li>
            <li><Link href="/privacy" className="transition-colors hover:text-brand-300">Privacy policy</Link></li>
            <li><span className="text-stone-400">Delivery within Surat</span></li>
            <li><span className="text-stone-400">Razorpay &amp; Cash on Delivery</span></li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-stone-500 sm:flex-row">
          <p>© {new Date().getFullYear()} gharkala — homemade with love in Surat 🧡</p>
          <p className="uppercase tracking-[0.2em]">Verified Homemade · Surat</p>
        </div>
      </div>
    </footer>
  );
}
