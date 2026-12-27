"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Heart, 
  ShoppingBag, 
  Trash2, 
  ArrowLeft, 
  Sparkles, 
  Check, 
  Share2, 
  MessageCircle,
  ExternalLink
} from "lucide-react";
import { useWishlistStore, WishlistItem } from "@/store/useWishlistStore";
import { useCartStore } from "@/store/useCartStore";
import { calculatePricing } from "@/lib/utils/pricing";
import { getProducts, Product, isProductInStock, getFallbackProductImage } from "@/lib/supabase/products";

export default function WishlistPage() {
  const { items, removeItem, clearWishlist } = useWishlistStore();
  const { addItem, openCart } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [catalogMap, setCatalogMap] = useState<Record<string, Product>>({});
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setMounted(true);
    let active = true;
    getProducts()
      .then((prods) => {
        if (!active) return;
        const map: Record<string, Product> = {};
        prods.forEach((p) => {
          map[p.id] = p;
          if (p.slug) map[p.slug] = p;
        });
        setCatalogMap(map);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const getLiveItem = (item: WishlistItem) => {
    const live = catalogMap[item.id] || (item.slug ? catalogMap[item.slug] : undefined);
    const inStock = live ? isProductInStock(live) : true;
    const effectivePrice = live?.price ?? item.price;
    const effectiveImage = live?.image_url || item.image_url || getFallbackProductImage(item);
    const isBundle = Boolean(live?.is_bundle || (live?.gender || item.gender || "").toLowerCase() === "bundle");
    return { live, inStock, effectivePrice, effectiveImage, isBundle };
  };

  const handleAddToCart = (item: WishlistItem) => {
    const { inStock, effectivePrice, effectiveImage, isBundle } = getLiveItem(item);
    if (!inStock) return;
    const pricing = calculatePricing(effectivePrice);
    addItem({
      id: item.id,
      slug: item.slug,
      name: item.name,
      price: pricing.discountedPrice,
      size: isBundle ? "Curated Bundle Set" : "50ml",
      quantity: 1,
      image_url: effectiveImage,
    });
    setAddedIds((prev) => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [item.id]: false }));
    }, 2000);
    openCart();
  };

  const handleAddAllToCart = () => {
    let addedAny = false;
    items.forEach((item) => {
      const { inStock, effectivePrice, effectiveImage, isBundle } = getLiveItem(item);
      if (!inStock) return;
      const pricing = calculatePricing(effectivePrice);
      addItem({
        id: item.id,
        slug: item.slug,
        name: item.name,
        price: pricing.discountedPrice,
        size: isBundle ? "Curated Bundle Set" : "50ml",
        quantity: 1,
        image_url: effectiveImage,
      });
      addedAny = true;
    });
    if (addedAny) openCart();
  };

  const handleShareWishlist = () => {
    if (items.length === 0) return;
    const names = items.map((i) => i.name).join(", ");
    const text = `Take a look at my curated Amour Essence Wishlist: ${names} - Discover luxury fragrances at https://amour-essence.com`;
    
    if (navigator.share) {
      navigator.share({
        title: "My Amour Essence Wishlist",
        text,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    }
  };

  // Pricing calculations
  const totalOriginal = items.reduce((sum, item) => sum + item.price, 0);
  const totalDiscounted = items.reduce((sum, item) => sum + calculatePricing(item.price).discountedPrice, 0);
  const totalSavings = totalOriginal - totalDiscounted;

  if (!mounted) {
    return (
      <div className="min-h-screen w-full bg-[#FBF8F3] text-[#2E211C] pt-24 sm:pt-32 pb-24 px-4 sm:px-6 lg:px-10 xl:px-12 font-sans font-medium text-base">
        <div className="w-full max-w-[1440px] mx-auto flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#A07C52] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#2E211C]">Loading Wishlist...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#FBF8F3] text-[#2E211C] pt-20 sm:pt-24 lg:pt-28 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-10 xl:px-12 relative selection:bg-[#2E211C] selection:text-[#FBF8F3] font-sans font-medium text-base">
      <div className="w-full max-w-[1440px] mx-auto relative z-10">
        
        {/* Navigation Breadcrumb */}
        <div className="mb-5 sm:mb-6 flex items-center justify-between gap-2 flex-wrap">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#2E211C] transition-colors"
          >
            <ArrowLeft size={15} />
            <span>Continue Shopping</span>
          </Link>
          <div className="flex items-center gap-2 text-sm font-sans font-medium uppercase tracking-[0.03em] text-[#2E211C]">
            <span>Amour Essence</span>
            <span>/</span>
            <span className="text-[#2E211C] font-semibold">Wishlist</span>
          </div>
        </div>

        {/* Wishlist Header */}
        <div className="flex flex-col items-center text-center 2xl:flex-row 2xl:items-end 2xl:justify-between 2xl:text-left gap-5 sm:gap-6 pb-6 sm:pb-8 border-b border-[#A07C52]/30">
          <div>
            <div className="inline-flex items-center justify-center 2xl:justify-start gap-3 mb-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.03em] flex items-center gap-1.5">
                <Heart size={13} className="fill-[#A07C52] text-[#A07C52]" />
                Personal Wardrobe
              </span>
              <span className="text-sm font-sans font-semibold text-[#2E211C]">
                {items.length} {items.length === 1 ? "Item" : "Items"} Saved
              </span>
            </div>
            <h1 className="font-serif font-bold text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl text-[#2E211C] tracking-tight">
              Your Fragrance Wishlist
            </h1>
            <p className="mt-2 text-base lg:text-lg text-[#2E211C] max-w-xl 2xl:max-w-2xl mx-auto 2xl:mx-0 font-medium leading-relaxed">
              Saved perfumes from your olfactory journey. Enjoy the sitewide 25% discount on all items when added to your bag.
            </p>
          </div>

          {/* Header Action Buttons */}
          {items.length > 0 && (
            <div className="flex items-center justify-center gap-2.5 sm:gap-3 flex-wrap">
              <button
                onClick={handleShareWishlist}
                className="px-4 py-2.5 rounded-xl border border-[#A07C52]/35 bg-[#E9DFD1]/60 hover:bg-[#E9DFD1] text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] transition-all flex items-center gap-2 cursor-pointer"
                title="Share wishlist"
              >
                <Share2 size={14} />
                <span>{copiedShare ? "Link Copied!" : "Share"}</span>
              </button>

              <button
                onClick={handleAddAllToCart}
                className="px-5 py-2.5 rounded-xl bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold text-sm font-sans uppercase tracking-[0.03em] transition-all flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <ShoppingBag size={14} />
                <span>Add All to Bag</span>
              </button>

              <button
                onClick={clearWishlist}
                className="p-2.5 rounded-xl border border-[#A07C52]/35 bg-[#E9DFD1]/60 text-[#2E211C] hover:bg-[#E9DFD1] transition-all cursor-pointer"
                title="Clear all saved items"
                aria-label="Clear all saved items"
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="py-20 sm:py-28 flex flex-col items-center justify-center text-center">
            <div className="w-20 h-20 rounded-full bg-[#E9DFD1] border border-[#A07C52]/40 flex items-center justify-center text-[#A07C52] mb-6 relative">
              <Heart size={32} className="text-[#2E211C]" />
              <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FBF8F3] border border-[#A07C52]/45 flex items-center justify-center">
                <Sparkles size={12} className="text-[#A07C52]" />
              </div>
            </div>

            <h2 className="font-serif font-bold text-2xl sm:text-3xl text-[#2E211C] mb-3">
              Your Wishlist is Empty
            </h2>
            <p className="text-[#2E211C] text-base max-w-md font-medium leading-relaxed mb-8">
              You haven&apos;t saved any signature scents yet. Browse our artisanal fragrance boutique and click the heart icon on any perfume to curate your personal collection.
            </p>

            <Link
              href="/shop"
              className="px-8 py-3.5 rounded-full bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold text-sm font-sans uppercase tracking-[0.04em] transition-all shadow-sm"
            >
              Explore All Perfumes
            </Link>
          </div>
        ) : (
          <>
            {/* Wishlist Items Grid */}
            <div className="mt-6 sm:mt-8 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 xl:gap-7">
              {items.map((item) => {
                const { inStock, effectivePrice, effectiveImage } = getLiveItem(item);
                const pricing = calculatePricing(effectivePrice);
                const isAdded = !!addedIds[item.id];

                return (
                  <div
                    key={item.id}
                    className="group bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] rounded-xl sm:rounded-2xl transition-all duration-300 flex flex-col overflow-hidden relative shadow-sm hover:shadow-md min-w-0"
                  >
                    {/* Top image & badges */}
                    <div className="relative aspect-[4/5] bg-[#FBF8F3] flex items-center justify-center overflow-hidden border-b border-[#A07C52]/20">
                      <Link href={`/shop/${item.slug}`} className="absolute inset-0 flex items-center justify-center">
                        {effectiveImage ? (
                          <img
                            src={effectiveImage}
                            alt={item.name}
                            className={`w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ${
                              !inStock ? "opacity-60 grayscale-[35%]" : ""
                            }`}
                            loading="lazy"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.dataset.fallbackApplied) return;
                              img.dataset.fallbackApplied = "1";
                              img.src = getFallbackProductImage(item);
                            }}
                          />
                        ) : (
                          <div className="text-[#2E211C] font-serif font-bold text-4xl">{item.name[0]}</div>
                        )}
                      </Link>

                      {/* Badges */}
                      <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-20 flex flex-col gap-1 items-start pointer-events-none">
                        {item.gender && (
                          <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-[#FBF8F3]/95 border border-[#A07C52]/35 text-sm font-sans font-semibold uppercase tracking-[0.02em] text-[#2E211C]">
                            {item.gender}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-[#E9DFD1]/95 border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm">
                          SALE 25% OFF
                        </span>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeItem(item.id)}
                        title="Remove from Wishlist"
                        aria-label="Remove from Wishlist"
                        className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-30 p-1.5 sm:p-2 rounded-full bg-[#2E211C] border border-[#2E211C] text-[#FBF8F3] hover:bg-[#3F2E27] transition-all duration-200 cursor-pointer"
                      >
                        <Heart size={15} className="fill-[#FBF8F3] text-[#FBF8F3]" />
                      </button>
                    </div>

                    {/* Card Body */}
                    <div className="p-3 sm:p-5 flex flex-col flex-1 min-w-0">
                      <div className="text-sm font-sans font-semibold text-[#2E211C] tracking-[0.02em] uppercase mb-1 line-clamp-1">
                        {item.fragrance_family || "Eau De Parfum"}
                      </div>

                      <Link
                        href={`/shop/${item.slug}`}
                        className="font-sans text-base sm:text-lg 2xl:text-xl text-[#2E211C] transition-colors font-bold mb-2 line-clamp-1"
                      >
                        {item.name}
                      </Link>

                      {/* Price Section */}
                      <div className="mt-auto pt-2.5 sm:pt-3 border-t border-[#A07C52]/20 flex items-center justify-between gap-1 flex-wrap mb-3 sm:mb-4">
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm text-[#2E211C] font-sans font-medium tabular-nums line-through">
                            {pricing.formattedOriginal}
                          </span>
                          <span className="text-base sm:text-lg font-sans font-bold tabular-nums text-[#2E211C]">
                            {pricing.formattedDiscounted}
                          </span>
                        </div>
                        {inStock ? (
                          <span className="text-sm font-sans font-semibold uppercase px-2 py-0.5 rounded bg-[#E9DFD1] text-[#2E211C] border border-[#A07C52]/35 shrink-0">
                            In Stock
                          </span>
                        ) : (
                          <span className="text-sm font-sans font-semibold uppercase px-2 py-0.5 rounded bg-[#2E211C] text-[#FBF8F3] border border-[#2E211C] shrink-0">
                            Out of Stock
                          </span>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="space-y-2">
                        <button
                          onClick={() => handleAddToCart(item)}
                          disabled={!inStock}
                          className={`w-full py-2.5 sm:py-3 rounded-xl text-sm font-sans uppercase tracking-[0.03em] font-semibold transition-all flex items-center justify-center gap-1.5 sm:gap-2 ${
                            !inStock
                              ? "bg-[#E9DFD1] text-[#2E211C] opacity-55 cursor-not-allowed"
                              : isAdded
                              ? "bg-[#2E211C] text-[#FBF8F3] cursor-pointer"
                              : "bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] shadow-sm cursor-pointer"
                          }`}
                        >
                          {!inStock ? (
                            <span>Sold Out</span>
                          ) : isAdded ? (
                            <>
                              <Check size={14} />
                              <span>Added to Bag</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={14} />
                              <span>Add to Bag</span>
                            </>
                          )}
                        </button>

                        <div className="flex gap-2">
                          <a
                            href={`https://wa.me/923148197278?text=${encodeURIComponent(
                              `Hello Amour Essence, I am interested in ordering my saved fragrance: ${item.name} on sale for ${pricing.formattedDiscounted}. Please assist me.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 rounded-lg border border-[#15803D] text-[#15803D] hover:bg-[#25D366] hover:text-[#FBF8F3] transition-colors text-sm font-sans font-semibold uppercase tracking-[0.02em] flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle size={13} />
                            <span>WhatsApp</span>
                          </a>

                          <Link
                            href={`/shop/${item.slug}`}
                            className="p-2 rounded-lg border border-[#A07C52]/35 text-[#2E211C] hover:bg-[#E9DFD1] transition-colors flex items-center justify-center"
                            title="View fragrance details"
                          >
                            <ExternalLink size={14} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Summary Bar */}
            <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-[#E9DFD1] border border-[#A07C52]/35 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
              <div>
                <div className="flex items-center gap-2 text-sm font-sans text-[#2E211C] mb-1 uppercase tracking-[0.03em] font-semibold">
                  <Sparkles size={14} className="text-[#A07C52]" />
                  <span>Wishlist Value with 25% Flash Discount</span>
                </div>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="font-sans font-bold text-2xl sm:text-3xl text-[#2E211C] tabular-nums">
                    {new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", minimumFractionDigits: 0 }).format(totalDiscounted)}
                  </span>
                  <span className="text-sm text-[#2E211C] line-through font-sans font-medium tabular-nums">
                    {new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", minimumFractionDigits: 0 }).format(totalOriginal)}
                  </span>
                  <span className="text-sm font-sans px-2.5 py-0.5 rounded bg-[#FBF8F3] text-[#2E211C] border border-[#A07C52]/35 font-semibold">
                    You save {new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", minimumFractionDigits: 0 }).format(totalSavings)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <Link
                  href="/shop"
                  className="flex-1 md:flex-none px-6 py-3.5 rounded-xl border border-[#A07C52]/40 bg-[#FBF8F3] hover:bg-[#FBF8F3]/80 text-sm font-sans font-semibold uppercase tracking-[0.04em] text-center transition-all text-[#2E211C]"
                >
                  Explore More
                </Link>
                <button
                  onClick={handleAddAllToCart}
                  className="flex-1 md:flex-none px-8 py-3.5 rounded-xl bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold text-sm font-sans uppercase tracking-[0.04em] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag size={14} />
                  <span>Add All to Bag</span>
                </button>
              </div>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
