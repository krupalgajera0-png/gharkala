import Link from "next/link";
import { getSession } from "@/lib/auth";
import CartBadge from "@/components/CartBadge";
import LogoutButton from "@/components/LogoutButton";

export default async function Header() {
  const { profile } = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-amber-700">
          ghar<span className="text-stone-800">kala</span>
          <span className="ml-2 hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline">
            ✓ Verified Homemade · Surat
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <Link href="/products" className="rounded-lg px-3 py-2 font-medium text-stone-700 hover:bg-stone-100">
            Shop
          </Link>
          <CartBadge />
          {profile ? (
            <>
              <Link href="/orders" className="rounded-lg px-3 py-2 font-medium text-stone-700 hover:bg-stone-100">
                Orders
              </Link>
              {profile.is_seller ? (
                <Link href="/seller" className="rounded-lg px-3 py-2 font-medium text-amber-700 hover:bg-amber-50">
                  Seller
                </Link>
              ) : (
                <Link href="/seller/apply" className="hidden rounded-lg px-3 py-2 font-medium text-amber-700 hover:bg-amber-50 sm:block">
                  Sell with us
                </Link>
              )}
              {profile.is_admin && (
                <Link href="/admin" className="rounded-lg px-3 py-2 font-medium text-purple-700 hover:bg-purple-50">
                  Admin
                </Link>
              )}
              <LogoutButton />
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
