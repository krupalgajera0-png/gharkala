import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatINR } from "@/lib/commission";

function isNew(createdAt: string) {
  return Date.now() - new Date(createdAt).getTime() < 1000 * 60 * 60 * 24 * 14;
}

export default function ProductCard({ product }: { product: Product }) {
  const photo = product.photos?.[0];
  const hoverPhoto = product.photos?.[1];

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="relative aspect-square w-full overflow-hidden bg-mist">
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt={product.title}
              loading="lazy"
              className={`h-full w-full object-cover transition duration-500 ${
                hoverPhoto
                  ? "group-hover:opacity-0"
                  : "group-hover:scale-105"
              }`}
            />
            {hoverPhoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hoverPhoto}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition duration-500 group-hover:scale-100 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-5xl">
            🎨
          </div>
        )}

        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {isNew(product.created_at) && product.stock > 0 && (
            <span className="bg-brand-500 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-white">
              New
            </span>
          )}
          {product.stock === 0 && (
            <span className="bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-white">
              Sold out
            </span>
          )}
        </div>

        {/* Hover CTA */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-ink/90 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition-transform duration-300 group-hover:translate-y-0">
          View product
        </div>
      </div>

      <div className="mt-4 text-center">
        {product.seller_profiles && (
          <p className="truncate text-[11px] uppercase tracking-[0.18em] text-ink-faint">
            {product.seller_profiles.shop_name}
          </p>
        )}
        <h3 className="mt-1 line-clamp-1 font-display text-[15px] text-ink transition-colors group-hover:text-brand-500">
          {product.title}
        </h3>
        <div className="mt-1 flex items-center justify-center gap-2 text-sm">
          <span className="font-semibold text-ink">{formatINR(product.price)}</span>
          {product.rating_count > 0 && (
            <span className="text-xs text-amber-500">
              ★ {Number(product.rating_avg).toFixed(1)}
              <span className="text-ink-faint"> ({product.rating_count})</span>
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
