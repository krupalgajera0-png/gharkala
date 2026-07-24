import Link from "next/link";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <nav className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm">
        {[
          ["/seller", "Dashboard"],
          ["/seller/products", "My products"],
          ["/seller/orders", "Orders"],
          ["/seller/payouts", "Earnings"],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-stone-600 hover:bg-amber-50 hover:text-amber-700"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}
