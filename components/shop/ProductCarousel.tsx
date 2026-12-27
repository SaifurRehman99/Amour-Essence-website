"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Heart, ShoppingBag, Check, Sparkles, ArrowRight } from "lucide-react";
import { Product, isProductInStock, getFallbackProductImage } from "@/lib/supabase/products";
import { calculatePricing, DISCOUNT_PERCENT } from "@/lib/utils/pricing";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useCartStore } from "@/store/useCartStore";

interface ProductCarouselProps {
  mensProducts: Product[];
  womensProducts: Product[];
  bundleProducts?: Product[];
  allProducts?: Product[];
}

export default function ProductCarousel({ mensProducts, womensProducts, bundleProducts, allProducts }: ProductCarouselProps) {
  const [activeTab, setActiveTab] = useState<"all" | "men" | "women" | "bundles">("all");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const { isInWishlist, toggleItem } = useWishlistStore();
  const { addItem, openCart } = useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prioritize in-stock perfumes before sold-out items
  const sortInStockFirst = (items: Product[]) => {
    return [...items].sort((a, b) => {
      const aIn = isProductInStock(a);
      const bIn = isProductInStock(b);
      if (aIn && !bIn) return -1;
      if (!aIn && bIn) return 1;
      return a.name.localeCompare(b.name);
    });
  };

  const combinedList = allProducts && allProducts.length > 0 
    ? allProducts 
    : [...mensProducts, ...womensProducts.filter(w => !mensProducts.some(m => m.id === w.id))];

  const bundleList = bundleProducts && bundleProducts.length > 0
    ? bundleProducts
    : (allProducts || []).filter(p => (p.gender || "").toLowerCase() === "bundle" || p.is_bundle === true);

  const rawProducts = 
    activeTab === "men" 
      ? mensProducts 
      : activeTab === "women" 
        ? womensProducts 
        : activeTab === "bundles"
          ? bundleList
          : combinedList;

  const displayedProducts = sortInStockFirst(rawProducts);

  // Check scroll position to enable/disable arrow buttons
  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [displayedProducts]);

  // Reset scroll to start when switching tabs
  const handleTabChange = (tab: "all" | "men" | "women" | "bundles") => {
    setActiveTab(tab);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  // Scroll with arrows
  const scroll = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector<HTMLElement>(".product-carousel-card")?.offsetWidth || 260;
    const scrollAmount = cardWidth * 1.5;
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  const handleAddToCart = (e: React.MouseEvent, p: Product) => {
    e.preventDefault();
    e.stopPropagation();
    const pricing = calculatePricing(p.price);
    addItem({
      id: p.id,
      slug: p.slug,
      name: p.name,
      price: pricing.discountedPrice,
      size: (p.is_bundle || p.gender?.toLowerCase() === 'bundle') ? "Curated Bundle Set" : "50ml",
      quantity: 1,
      image_url: p.image_url,
    });
    setAddedIds((prev) => ({ ...prev, [p.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [p.id]: false }));
    }, 1800);
    openCart();
  };

  return (
    <section className="relative w-full bg-[#FBF8F3] z-10 border-t border-[#A07C52]/25 py-12 md:py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10">
        
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E9DFD1] border border-[#A07C52]/35 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.04em]">
                <Sparkles size={12} className="text-[#A07C52]" />
                Curated Haute Parfumerie
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl text-[#2E211C] font-bold tracking-tight">
              Discover Bestsellers
            </h2>
            <p className="text-base text-[#2E211C] font-medium mt-1 max-w-md">
              Swipe or use the arrows to explore our signature luxury fragrances.
            </p>
          </div>

          {/* Tab Selector + Arrow Buttons */}
          <div className="flex items-center justify-between sm:justify-end gap-3 flex-wrap">
            {/* Filter Tabs */}
            <div className="flex items-center bg-[#E9DFD1] p-1 rounded-xl border border-[#A07C52]/30">
              <button
                onClick={() => handleTabChange("all")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-sans font-semibold uppercase tracking-[0.03em] transition-all cursor-pointer ${
                  activeTab === "all"
                    ? "bg-[#2E211C] text-[#FBF8F3] shadow-sm"
                    : "text-[#2E211C]"
                }`}
              >
                All
              </button>
              <button
                onClick={() => handleTabChange("men")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-sans font-semibold uppercase tracking-[0.03em] transition-all cursor-pointer ${
                  activeTab === "men"
                    ? "bg-[#2E211C] text-[#FBF8F3] shadow-sm"
                    : "text-[#2E211C]"
                }`}
              >
                Men
              </button>
              <button
                onClick={() => handleTabChange("women")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-sans font-semibold uppercase tracking-[0.03em] transition-all cursor-pointer ${
                  activeTab === "women"
                    ? "bg-[#2E211C] text-[#FBF8F3] shadow-sm"
                    : "text-[#2E211C]"
                }`}
              >
                Women
              </button>
              <button
                onClick={() => handleTabChange("bundles")}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-sans font-semibold uppercase tracking-[0.03em] transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "bundles"
                    ? "bg-[#2E211C] text-[#FBF8F3] shadow-sm"
                    : "text-[#2E211C]"
                }`}
              >
                <span>🎁</span> Bundles
              </button>
            </div>

            {/* Left & Right Arrow Navigation */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => scroll("left")}
                disabled={!canScrollLeft}
                aria-label="Previous products"
                className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                  canScrollLeft
                    ? "bg-[#E9DFD1] border-[#A07C52]/40 text-[#2E211C] hover:bg-[#2E211C] hover:text-[#FBF8F3] active:scale-95"
                    : "bg-[#E9DFD1]/40 border-[#A07C52]/15 text-[#2E211C] opacity-40 cursor-not-allowed"
                }`}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => scroll("right")}
                disabled={!canScrollRight}
                aria-label="Next products"
                className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                  canScrollRight
                    ? "bg-[#E9DFD1] border-[#A07C52]/40 text-[#2E211C] hover:bg-[#2E211C] hover:text-[#FBF8F3] active:scale-95"
                    : "bg-[#E9DFD1]/40 border-[#A07C52]/15 text-[#2E211C] opacity-40 cursor-not-allowed"
                }`}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Carousel Container */}
        <div className="relative group/carousel">
          
          {/* Edge Left Floating Arrow on Desktop */}
          {canScrollLeft && (
            <button
              onClick={() => scroll("left")}
              aria-label="Scroll left"
              className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-30 w-11 h-11 rounded-full bg-[#FBF8F3] border border-[#A07C52]/50 text-[#2E211C] hover:bg-[#2E211C] hover:text-[#FBF8F3] items-center justify-center shadow-md transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          {/* Edge Right Floating Arrow on Desktop */}
          {canScrollRight && (
            <button
              onClick={() => scroll("right")}
              aria-label="Scroll right"
              className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-30 w-11 h-11 rounded-full bg-[#FBF8F3] border border-[#A07C52]/50 text-[#2E211C] hover:bg-[#2E211C] hover:text-[#FBF8F3] items-center justify-center shadow-md transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <ChevronRight size={20} />
            </button>
          )}

          {/* Horizontal Scroll Track: Touch Swipe enabled with finger */}
          <div
            ref={scrollRef}
            tabIndex={0}
            className="flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory py-4 px-1 focus:outline-none [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {displayedProducts.length > 0 ? (
              displayedProducts.map((p) => {
                const pricing = calculatePricing(p.price);
                const isSaved = mounted && isInWishlist(p.id);
                const isAdded = !!addedIds[p.id];
                const inStock = isProductInStock(p);

                return (
                  <div
                    key={p.id}
                    className={`product-carousel-card flex-shrink-0 w-[210px] sm:w-[240px] md:w-[260px] snap-start group bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] rounded-2xl transition-all duration-300 flex flex-col overflow-hidden relative shadow-sm hover:shadow-md ${
                      !inStock ? "opacity-85" : ""
                    }`}
                  >
                    {/* Top image area */}
                    <div className="relative aspect-[4/5] bg-[#FBF8F3] border-b border-[#A07C52]/20 overflow-hidden flex items-center justify-center">
                      <Link href={`/shop/${p.slug}`} className="absolute inset-0 flex items-center justify-center">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            width={520}
                            height={650}
                            className={`w-full h-full object-contain p-3.5 transition-transform duration-500 group-hover:scale-105 [image-rendering:auto] ${
                              !inStock ? "opacity-60 grayscale-[30%]" : ""
                            }`}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.dataset.fallbackApplied) return;
                              img.dataset.fallbackApplied = "1";
                              img.src = getFallbackProductImage(p);
                            }}
                          />
                        ) : (
                          <div className="text-[#2E211C] font-serif font-bold text-4xl">{p.name[0]}</div>
                        )}
                      </Link>

                      {/* Top Left Badges */}
                      <div className="absolute top-3 left-3 z-20 flex flex-col gap-1 items-start pointer-events-none">
                        {(p.gender?.toLowerCase() === 'bundle' || p.is_bundle) ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#2E211C] text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm">
                            🎁 BUNDLE SET
                          </span>
                        ) : p.gender ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#FBF8F3]/95 border border-[#A07C52]/35 text-sm font-sans font-semibold uppercase tracking-[0.02em] text-[#2E211C]">
                            {p.gender}
                          </span>
                        ) : null}
                        {inStock ? (
                          <span className="px-2 py-0.5 rounded bg-[#E9DFD1]/95 border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm">
                            {DISCOUNT_PERCENT}% OFF
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-[#E9DFD1] text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.02em] shadow-sm border border-[#2E211C]/35">
                            OUT OF STOCK
                          </span>
                        )}
                      </div>

                      {/* Wishlist Heart Button */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleItem(p);
                        }}
                        title={isSaved ? "Remove from Wishlist" : "Save to Wishlist"}
                        aria-label={isSaved ? "Remove from Wishlist" : "Save to Wishlist"}
                        className={`absolute top-3 right-3 z-30 p-2 rounded-full border transition-all duration-200 cursor-pointer active:scale-90 ${
                          isSaved
                            ? "bg-[#2E211C] border-[#2E211C] text-[#FBF8F3]"
                            : "bg-[#FBF8F3]/95 border-[#A07C52]/35 text-[#2E211C] hover:bg-[#E9DFD1]"
                        }`}
                      >
                        <Heart size={14} className={isSaved ? "fill-[#FBF8F3] text-[#FBF8F3] scale-105" : ""} />
                      </button>
                    </div>

                    {/* Card Content */}
                    <div className="p-3.5 sm:p-4 flex flex-col flex-1 relative z-10">
                      <div className="text-sm font-sans font-semibold text-[#2E211C] tracking-[0.02em] uppercase mb-1 line-clamp-1">
                        {p.fragrance_family || "Eau De Parfum"}
                      </div>
                      
                      <Link
                        href={`/shop/${p.slug}`}
                        className="font-sans text-base sm:text-lg text-[#2E211C] transition-colors font-bold mb-2 line-clamp-1"
                      >
                        {p.name}
                      </Link>

                      {/* Price breakdown */}
                      <div className="mt-auto pt-2 sm:pt-2.5 border-t border-[#A07C52]/20 flex items-center justify-between gap-1 mb-3">
                        <div className="flex flex-col">
                          <span className="text-sm text-[#2E211C] font-sans font-medium tabular-nums line-through">
                            {pricing.formattedOriginal}
                          </span>
                          <span className="text-base font-sans font-bold tabular-nums text-[#2E211C]">
                            {pricing.formattedDiscounted}
                          </span>
                        </div>
                        {inStock ? (
                          <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.02em] bg-[#E9DFD1] px-2 py-0.5 rounded border border-[#A07C52]/35">
                            Save {DISCOUNT_PERCENT}%
                          </span>
                        ) : (
                          <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.02em] bg-[#E9DFD1] px-2 py-0.5 rounded border border-[#A07C52]/30">
                            Sold Out
                          </span>
                        )}
                      </div>

                      {/* Add to Bag action or Out of Stock indicator */}
                      {inStock ? (
                        <button
                          onClick={(e) => handleAddToCart(e, p)}
                          className={`w-full py-2.5 rounded-xl text-sm font-sans uppercase tracking-[0.03em] font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                            isAdded
                              ? "bg-[#2E211C] text-[#FBF8F3]"
                              : "bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3]"
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check size={14} />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={14} />
                              <span>Add to Bag</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          disabled
                          className="w-full py-2.5 rounded-xl text-sm font-sans uppercase tracking-[0.03em] font-semibold bg-[#E9DFD1] text-[#2E211C] opacity-55 border border-[#A07C52]/25 cursor-not-allowed flex items-center justify-center gap-1.5"
                        >
                          <span>Out of Stock</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="w-full py-16 text-center text-[#2E211C] font-sans font-medium text-base">
                Loading Bestsellers...
              </div>
            )}
          </div>
        </div>

        {/* Bottom Callout & Mobile swipe hint */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#A07C52]/25 text-base">
          <p className="text-[#2E211C] font-medium text-center sm:text-left flex items-center gap-1.5">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#A07C52]" />
            <span>Swipe with finger on mobile or use navigation arrows to browse.</span>
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] transition-colors font-semibold shrink-0"
          >
            <span>View All Fragrances</span>
            <ArrowRight size={14} />
          </Link>
        </div>

      </div>
    </section>
  );
}
