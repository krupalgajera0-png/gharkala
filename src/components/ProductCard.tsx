import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatINR } from "@/lib/commission";

export default function ProductCard({ product }: { product: Product }) {
  const photo = product.photos?.[0];
  return (
    <Link
      href={`/products/${product.id}`}
      className="group overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:shadow-md"
    >
      <div className="aspect-square w-full overflow-hidden bg-stone-100">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-4xl">
            🎨
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-2 text-sm font-medium text-stone-800">
          {product.title}
        </h3>
        <div className="mt-1 flex items-center justify-between">
          <span className="font-bold text-stone-900">{formatINR(product.price)}</span>
          {product.rating_count > 0 && (
            <span className="text-xs text-amber-600">
              ★ {Number(product.rating_avg).toFixed(1)}
            </span>
          )}
        </div>
        {product.seller_profiles && (
          <p className="mt-1 truncate text-xs text-stone-500">
            {product.seller_profiles.shop_name}
          </p>
        )}
        {product.stock === 0 && (
          <p className="mt-1 text-xs font-semibold text-red-600">Out of stock</p>
        )}
      </div>
    </Link>
  );
}
