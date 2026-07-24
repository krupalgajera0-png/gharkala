import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav className="flex gap-1 overflow-x-auto rounded-xl bg-stone-800 p-1">
        {[
          ["/admin", "Dashboard"],
          ["/admin/sellers", "Sellers"],
          ["/admin/products", "Products"],
          ["/admin/orders", "Orders"],
          ["/admin/delivery", "Delivery"],
          ["/admin/payouts", "Payouts"],
          ["/admin/disputes", "Disputes"],
          ["/admin/settings", "Settings"],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-stone-300 hover:bg-stone-700 hover:text-white"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}
