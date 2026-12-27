"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Product, isProductInStock, getFallbackProductImage } from "@/lib/supabase/products";
import { calculatePricing, DISCOUNT_PERCENT } from "@/lib/utils/pricing";
import { useWishlistStore } from "@/store/useWishlistStore";

export default function ProductCard({ product }: { product: Product }) {
  const pricing = calculatePricing(product.price);
  const { isInWishlist, toggleItem } = useWishlistStore();
  const [mounted, setMounted] = useState(false);
  const inStock = isProductInStock(product);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isSaved = mounted && isInWishlist(product.id);

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleItem(product);
  };

  return (
    <div
      className={`group flex flex-col justify-between bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] rounded-xl sm:rounded-2xl transition-colors duration-300 shadow-sm hover:shadow-md overflow-hidden ${
        !inStock ? "opacity-85" : ""
      }`}
    >
      {/* 1. Clean, Crisp Photography Frame (Zero edge darkening or vignette fade) */}
      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#FBF8F3] border-b border-[#A07C52]/20 shrink-0">
        <Link href={`/shop/${product.slug}`} className="block w-full h-full">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              width={480}
              height={504}
              className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                !inStock ? "opacity-65 grayscale-[30%]" : ""
              }`}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (img.dataset.fallbackApplied) return;
                img.dataset.fallbackApplied = "1";
                img.src = getFallbackProductImage(product);
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#E9DFD1] text-[#2E211C] font-serif font-bold text-3xl sm:text-4xl">
              {product.name[0]}
            </div>
          )}
        </Link>

        {/* Top Badges & Wishlist */}
        <div className="absolute top-2.5 inset-x-2.5 sm:top-3 sm:inset-x-3 flex items-start justify-between pointer-events-none">
          <div className="flex flex-col gap-1 items-start">
            {product.gender?.toLowerCase() === "bundle" || product.is_bundle ? (
              <span className="pointer-events-auto px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#2E211C] border border-[#A07C52]/50 text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm">
                Gift Set
              </span>
            ) : (
              <span className="pointer-events-auto px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#FBF8F3]/95 border border-[#A07C52]/35 text-sm font-sans font-semibold uppercase tracking-[0.02em] text-[#2E211C] shadow-sm">
                {product.gender}
              </span>
            )}
            {inStock ? (
              <span className="pointer-events-auto px-2 py-0.5 rounded-lg bg-[#E9DFD1]/95 border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm">
                {DISCOUNT_PERCENT}% OFF
              </span>
            ) : (
              <span className="pointer-events-auto px-2 py-0.5 rounded-lg bg-[#E9DFD1] border border-[#2E211C]/35 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm">
                OUT OF STOCK
              </span>
            )}
          </div>

          <button
            onClick={handleWishlistToggle}
            title={isSaved ? "Remove from Wishlist" : "Save to Wishlist"}
            aria-label={isSaved ? "Remove from Wishlist" : "Save to Wishlist"}
            className={`pointer-events-auto p-2 rounded-full border transition-colors duration-200 active:scale-90 cursor-pointer shadow-sm ${
              isSaved
                ? "bg-[#2E211C] border-[#2E211C] text-[#FBF8F3]"
                : "bg-[#FBF8F3]/95 border-[#A07C52]/35 text-[#2E211C] hover:bg-[#E9DFD1]"
            }`}
          >
            <Heart
              size={15}
              className={`transition-transform duration-200 ${isSaved ? "fill-[#FBF8F3] text-[#FBF8F3] scale-110" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* 2. Architectural Product Details Footer */}
      <div className="p-3 sm:p-4 lg:p-5 2xl:p-6 flex-1 flex flex-col justify-between bg-[#FBF8F3] min-w-0">
        <div>
          <div className="text-sm font-sans text-[#2E211C] tracking-[0.02em] uppercase mb-0.5 font-semibold truncate">
            {product.fragrance_family}
          </div>
          <Link
            href={`/shop/${product.slug}`}
            className="block font-sans text-base sm:text-lg 2xl:text-xl text-[#2E211C] transition-colors font-bold mb-1 truncate"
          >
            {product.name}
          </Link>
        </div>
        <div className="mt-2 pt-2.5 border-t border-[#A07C52]/20 flex items-end justify-between gap-1 sm:gap-2">
          <div className="flex flex-col min-w-0">
            <span className="text-sm text-[#2E211C] font-sans font-medium tabular-nums line-through">
              {pricing.formattedOriginal}
            </span>
            <span className="text-base sm:text-lg text-[#2E211C] font-sans font-bold tabular-nums tracking-tight">
              {pricing.formattedDiscounted}
            </span>
          </div>
          <Link
            href={`/shop/${product.slug}`}
            className="text-sm font-sans font-semibold uppercase tracking-[0.02em] flex items-center gap-1 transition-colors pb-0.5 cursor-pointer shrink-0 text-[#2E211C]"
          >
            <span className="hidden sm:inline">{inStock ? "Inspect" : "Sold"}</span> <span>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
