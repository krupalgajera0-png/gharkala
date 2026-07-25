import Link from "next/link";
import { getSession } from "@/lib/auth";
import CartBadge from "@/components/CartBadge";
import LogoutButton from "@/components/LogoutButton";

export default async function Header() {
  const { profile } = await getSession();

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-ink text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-6 px-4 py-2 text-[11px] font-medium uppercase tracking-[0.2em] sm:justify-between">
          <p className="hidden sm:block">✓ Every product verified homemade</p>
          <p>Free delivery in Surat above ₹499</p>
          <p className="hidden sm:block">Razorpay · Cash on delivery</p>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          {/* Logo */}
          <Link href="/" className="font-display text-[26px] leading-none text-ink">
            ghar<span className="text-brand-500">kala</span>
          </Link>

          {/* Primary nav */}
          <nav className="hidden items-center gap-7 md:flex">
            <Link href="/" className="nav-link">Home</Link>
            <Link href="/products" className="nav-link">Shop</Link>
            <Link href="/products?sort=newest" className="nav-link">New arrivals</Link>
            <Link href="/products?sort=rating" className="nav-link">Best rated</Link>
            {profile?.is_seller ? (
              <Link href="/seller" className="nav-link text-brand-500">Seller</Link>
            ) : (
              <Link href="/seller/apply" className="nav-link text-brand-500">Sell with us</Link>
            )}
            {profile?.is_admin && (
              <Link href="/admin" className="nav-link">Admin</Link>
            )}
          </nav>

          {/* Icons */}
          <div className="flex items-center gap-1 text-sm">
            <Link
              href="/products"
              aria-label="Search"
              className="p-2 text-ink transition-colors hover:text-brand-500"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" strokeLinecap="round" />
              </svg>
            </Link>
            {profile ? (
              <Link
                href="/orders"
                aria-label="My orders"
                className="p-2 text-ink transition-colors hover:text-brand-500"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" strokeLinecap="round" />
                </svg>
              </Link>
            ) : (
              <Link
                href="/login"
                aria-label="Login"
                className="p-2 text-ink transition-colors hover:text-brand-500"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" strokeLinecap="round" />
                </svg>
              </Link>
            )}
            <CartBadge />
            {profile && <LogoutButton />}
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="flex items-center gap-5 overflow-x-auto border-t border-line px-4 py-2.5 no-scrollbar md:hidden">
          <Link href="/" className="nav-link whitespace-nowrap">Home</Link>
          <Link href="/products" className="nav-link whitespace-nowrap">Shop</Link>
          <Link href="/products?sort=newest" className="nav-link whitespace-nowrap">New arrivals</Link>
          {profile?.is_seller ? (
            <Link href="/seller" className="nav-link whitespace-nowrap text-brand-500">Seller</Link>
          ) : (
            <Link href="/seller/apply" className="nav-link whitespace-nowrap text-brand-500">Sell with us</Link>
          )}
          {profile?.is_admin && (
            <Link href="/admin" className="nav-link whitespace-nowrap">Admin</Link>
          )}
          {profile && (
            <Link href="/orders" className="nav-link whitespace-nowrap">Orders</Link>
          )}
        </nav>
      </header>
    </>
  );
}
