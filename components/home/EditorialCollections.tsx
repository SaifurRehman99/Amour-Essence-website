"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ShoppingBag, Heart, Check, Sparkles, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Product, isProductInStock, getFallbackProductImage } from "@/lib/supabase/products";
import { calculatePricing } from "@/lib/utils/pricing";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";

interface EditorialCollectionsProps {
  products: Product[];
  isLoading?: boolean;
}

export default function EditorialCollections({ products, isLoading = false }: EditorialCollectionsProps) {
  const [selectedFilter, setSelectedFilter] = useState<"all" | "men" | "women" | "bundle">("all");
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  const carouselRef = useRef<HTMLDivElement>(null);
  const collectionStageRef = useRef<HTMLDivElement>(null);

  const { addItem, openCart } = useCartStore();
  const { isInWishlist, toggleItem } = useWishlistStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !collectionStageRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        collectionStageRef.current,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: "power2.out",
          force3D: true,
          scrollTrigger: {
            trigger: collectionStageRef.current,
            start: "top 92%",
            once: true,
          },
        }
      );
    }, collectionStageRef);
    return () => ctx.revert();
  }, []);

  // Memoized filtering & sorting so re-renders never stall touch scrolling
  const sortedProducts = useMemo(() => {
    const filtered = products.filter((p) => {
      if (selectedFilter === "all") return true;
      if (selectedFilter === "bundle") {
        return (p.gender || "").toLowerCase() === "bundle" || p.is_bundle === true;
      }
      const g = (p.gender || "").toLowerCase();
      return g === selectedFilter || g === "unisex";
    });

    return [...filtered].sort((a, b) => {
      const aIn = isProductInStock(a);
      const bIn = isProductInStock(b);
      if (aIn && !bIn) return -1;
      if (!aIn && bIn) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [products, selectedFilter]);

  // Track carousel scroll state cleanly via rAF to keep 60fps swipe performance
  const rafRef = useRef<number | null>(null);
  const updateScrollState = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = carouselRef.current;
      if (!el) return;
      const { scrollLeft, scrollWidth, clientWidth } = el;
      setCanScrollLeft(scrollLeft > 12);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 12);

      const maxScroll = scrollWidth - clientWidth;
      setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, scrollLeft / maxScroll)) : 0);
    });
  }, []);

  // Reset scroll to start when filter changes
  useEffect(() => {
    const el = carouselRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    }
    const timer = setTimeout(updateScrollState, 120);
    return () => clearTimeout(timer);
  }, [selectedFilter, updateScrollState]);

  // Initial and window resize listeners
  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState, { passive: true });
    return () => {
      window.removeEventListener("resize", updateScrollState);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [sortedProducts.length, updateScrollState]);

  // Responsive Arrow Navigation
  const scrollCarousel = (direction: "left" | "right") => {
    const container = carouselRef.current;
    if (!container) return;

    const firstCard = container.querySelector<HTMLElement>(".product-carousel-card");
    const cardWidth = firstCard ? firstCard.offsetWidth : 280;
    const computedGap = parseFloat(window.getComputedStyle(container).columnGap || "16") || 16;
    const stepCards = window.innerWidth >= 1024 ? 2 : 1;
    const scrollAmount = (cardWidth + computedGap) * stepCards;

    container.scrollBy({
      left: direction === "right" ? scrollAmount : -scrollAmount,
      behavior: "smooth",
    });
  };

  const handleAddToCart = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isProductInStock(product)) return;

    const isBundle = product.is_bundle || (product.gender || "").toLowerCase() === "bundle";
    const pricing = calculatePricing(product.price);

    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: pricing.discountedPrice,
      size: isBundle ? "Curated Bundle Set" : "50ml",
      image_url: product.image_url,
      quantity: 1,
    });
    openCart();

    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1600);
  };

  const handleToggleWishlist = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    toggleItem(product);
  };

  return (
    <section
      id="compartment-wardrobe"
      className="relative w-full min-h-[85dvh] flex flex-col justify-between py-6 sm:py-8 lg:py-10 bg-[#FBF8F3] text-[#2E211C] overflow-x-clip scroll-mt-0"
    >
      <div id="collections" className="absolute top-0 pointer-events-none" />


      <div ref={collectionStageRef} className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 flex-1 flex flex-col justify-between">
        {/* Section Title, Filter Tabs & Carousel Arrow Controls */}
        <div className="flex flex-col items-center text-center 2xl:flex-row 2xl:items-end 2xl:justify-between 2xl:text-left gap-4 sm:gap-5 pb-4 sm:pb-5 border-b border-[#A07C52]/25">
          <div>
            <div className="inline-flex items-center justify-center 2xl:justify-start gap-1.5 sm:gap-2 text-sm font-sans font-semibold tracking-[0.04em] text-[#2E211C] uppercase mb-1.5">
              <Sparkles size={14} className="text-[#A07C52]" />
              <span>Bestselling Luxury Perfumes</span>
            </div>
            <h2 className="font-serif text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-tight">
              Our Signature{" "}
              <span className="italic font-serif font-bold text-[#2E211C]">
                Collection
              </span>
            </h2>
            <p className="mt-2 text-base lg:text-lg text-[#2E211C] font-medium max-w-xl 2xl:max-w-2xl mx-auto 2xl:mx-0 leading-relaxed">
              Every fragrance is crafted with 35% pure perfume oils to last all day. Swipe or use the arrows to explore.
            </p>
          </div>

          {/* Interactive Filter Tabs & Quick Arrow Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-full 2xl:w-auto">
            <div className="flex items-center gap-1 sm:gap-1.5 p-1 rounded-xl bg-[#E9DFD1] border border-[#A07C52]/30 overflow-x-auto scrollbar-hide max-w-full">
              {[
                { key: "all" as const, label: products.length > 0 ? `All (${products.length})` : "All" },
                { key: "men" as const, label: "For Men" },
                { key: "women" as const, label: "For Women" },
                { key: "bundle" as const, label: "Bundles" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setSelectedFilter(tab.key)}
                  className={`px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-lg text-sm font-sans font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedFilter === tab.key
                      ? "bg-[#2E211C] text-[#FBF8F3] shadow-sm"
                      : "text-[#2E211C] hover:bg-[#FBF8F3]/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Arrow Controls */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => scrollCarousel("left")}
                disabled={!canScrollLeft}
                aria-label="Previous perfumes"
                className={`p-2 sm:p-2 rounded-xl bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] transition-all cursor-pointer ${
                  !canScrollLeft
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:bg-[#2E211C] hover:text-[#FBF8F3] hover:border-[#2E211C] active:scale-95"
                }`}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => scrollCarousel("right")}
                disabled={!canScrollRight}
                aria-label="Next perfumes"
                className={`p-2 sm:p-2 rounded-xl bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] transition-all cursor-pointer ${
                  !canScrollRight
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:bg-[#2E211C] hover:text-[#FBF8F3] hover:border-[#2E211C] active:scale-95"
                }`}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* ============================================================
            RESPONSIVE SINGLE-LINE CAROUSEL
        ============================================================ */}
        <div className="relative mt-4 sm:mt-5 w-full">
          {/* Floating Left Arrow (Tablet & Desktop) */}
          <button
            onClick={() => scrollCarousel("left")}
            disabled={!canScrollLeft}
            aria-label="Scroll left"
            className={`hidden md:flex absolute -left-3 lg:-left-5 top-[42%] -translate-y-1/2 z-20 w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-[#FBF8F3]/95 border border-[#A07C52]/45 text-[#2E211C] items-center justify-center shadow-md transition-all cursor-pointer ${
              !canScrollLeft ? "opacity-0 pointer-events-none" : "opacity-100 hover:bg-[#2E211C] hover:text-[#FBF8F3] hover:border-[#2E211C] hover:scale-105 active:scale-95"
            }`}
          >
            <ChevronLeft size={20} />
          </button>

          {/* Horizontal Carousel Track */}
          <div
            ref={carouselRef}
            onScroll={updateScrollState}
            className="flex gap-3.5 sm:gap-4 lg:gap-5 xl:gap-6 overflow-x-auto overflow-y-visible snap-x snap-proximity py-2 px-0.5 scrollbar-hide [touch-action:pan-x_pan-y] [-webkit-overflow-scrolling:touch]"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {isLoading && sortedProducts.length === 0 ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={`skeleton-${i}`}
                  className="product-carousel-card w-[72vw] min-w-[235px] max-w-[275px] min-[480px]:w-[calc(50%-8px)] min-[480px]:max-w-none sm:w-[calc(33.333%-11px)] lg:w-[calc(25%-15px)] xl:w-[calc(25%-18px)] shrink-0 snap-start"
                >
                  <div className="rounded-2xl bg-[#E9DFD1]/50 border border-[#A07C52]/20 overflow-hidden animate-pulse">
                    <div className="aspect-[4/4.3] w-full bg-[#E9DFD1]/80" />
                    <div className="p-4 space-y-2.5 bg-[#FBF8F3]">
                      <div className="h-2.5 w-20 bg-[#A07C52]/20 rounded" />
                      <div className="h-5 w-32 bg-[#2E211C]/15 rounded" />
                      <div className="h-3 w-40 bg-[#2E211C]/10 rounded" />
                      <div className="pt-3 border-t border-[#A07C52]/15 flex items-center justify-between">
                        <div className="h-5 w-20 bg-[#A07C52]/20 rounded" />
                        <div className="h-8 w-24 bg-[#2E211C]/15 rounded-xl" />
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              sortedProducts.map((product, idx) => {
                const inStock = isProductInStock(product);
                const pricing = calculatePricing(product.price);
                const isWishlisted = mounted && isInWishlist(product.id);
                const isAdded = !!addedIds[product.id];
                const isBundle = product.is_bundle || (product.gender || "").toLowerCase() === "bundle";

                return (
                  <div
                    key={product.id}
                    className="product-carousel-card w-[72vw] min-w-[235px] max-w-[275px] min-[480px]:w-[calc(50%-8px)] min-[480px]:max-w-none sm:w-[calc(33.333%-11px)] lg:w-[calc(25%-15px)] xl:w-[calc(25%-18px)] shrink-0 snap-start"
                  >
                    <div className="group h-full flex flex-col rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-colors duration-300 overflow-hidden shadow-sm hover:shadow-md">
                      {/* 1. Clean, Crisp, Full-Clarity Photography Stage */}
                      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#FBF8F3] border-b border-[#A07C52]/20 shrink-0">
                        <Link href={`/shop/${product.slug}`} className="block w-full h-full">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              width={480}
                              height={504}
                              loading="eager"
                              fetchPriority={idx < 4 ? "high" : "auto"}
                              decoding="async"
                              className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                                !inStock ? "opacity-65 grayscale-[30%]" : "opacity-100"
                              }`}
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (img.dataset.fallbackApplied) return;
                                img.dataset.fallbackApplied = "1";
                                img.src = getFallbackProductImage(product);
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-[#E9DFD1] text-[#2E211C] font-serif font-bold text-4xl">
                              {product.name[0]}
                            </div>
                          )}
                        </Link>

                        {/* Top Corner Controls: Crisp High-Contrast Luxury Pills */}
                        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between pointer-events-none">
                          <div>
                            {isBundle ? (
                              <span className="pointer-events-auto inline-block bg-[#2E211C] border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.03em] px-2.5 py-1 rounded-lg shadow-sm">
                                Gift Set
                              </span>
                            ) : !inStock ? (
                              <span className="pointer-events-auto inline-block bg-[#E9DFD1] border border-[#A07C52]/50 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.03em] px-2.5 py-1 rounded-lg shadow-sm">
                                Sold Out
                              </span>
                            ) : (
                              <span className="pointer-events-auto inline-block bg-[#FBF8F3]/95 border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold uppercase tracking-[0.03em] px-2.5 py-1 rounded-lg shadow-sm">
                                Pure Oil 35%
                              </span>
                            )}
                          </div>

                          <button
                            onClick={(e) => handleToggleWishlist(e, product)}
                            className={`pointer-events-auto p-2.5 sm:p-2 rounded-full border transition-colors duration-200 cursor-pointer shadow-sm ${
                              isWishlisted
                                ? "bg-[#2E211C] border-[#2E211C] text-[#FBF8F3]"
                                : "bg-[#FBF8F3]/95 border-[#A07C52]/30 text-[#2E211C] hover:bg-[#E9DFD1]"
                            }`}
                            aria-label="Toggle Wishlist"
                          >
                            <Heart size={15} fill={isWishlisted ? "currentColor" : "none"} />
                          </button>
                        </div>
                      </div>

                      {/* 2. Architectural Product Details & Action Footer */}
                      <div className="p-4 flex-1 flex flex-col justify-between bg-[#FBF8F3] min-w-0">
                        <div>
                          <div className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] truncate">
                            {product.fragrance_family || "Luxury Perfume"}
                          </div>

                          <Link href={`/shop/${product.slug}`} className="block mt-1">
                            <h3 className="font-sans text-lg lg:text-xl font-bold text-[#2E211C] transition-colors truncate">
                              {product.name}
                            </h3>
                          </Link>

                          {product.top_notes && product.top_notes.length > 0 && (
                            <p className="mt-1 text-base text-[#2E211C] line-clamp-1 font-medium">
                              <span className="text-[#2E211C] font-semibold">Notes:</span> {product.top_notes.join(", ")}
                            </p>
                          )}
                        </div>

                        {/* Pricing and Add to Bag */}
                        <div className="mt-3.5 pt-3 border-t border-[#A07C52]/20 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="font-sans text-base lg:text-lg font-bold text-[#2E211C] tabular-nums whitespace-nowrap">
                                Rs. {pricing.discountedPrice.toLocaleString()}
                              </span>
                              {(product.compare_at_price || pricing.originalPrice > pricing.discountedPrice) && (
                                <span className="font-sans text-sm text-[#2E211C] line-through tabular-nums whitespace-nowrap font-medium">
                                  Rs. {(product.compare_at_price || pricing.originalPrice).toLocaleString()}
                                </span>
                              )}
                            </div>
                            <span className="text-sm text-[#2E211C] font-sans font-semibold block mt-0.5 truncate">
                              25% Off Applied
                            </span>
                          </div>

                          {inStock ? (
                            <button
                              onClick={(e) => handleAddToCart(e, product)}
                              className={`px-3.5 py-2.5 sm:py-2 rounded-xl font-semibold text-sm tracking-[0.03em] uppercase transition-all duration-200 flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0 ${
                                isAdded
                                  ? "bg-[#2E211C] text-[#FBF8F3]"
                                  : "bg-[#2E211C] text-[#FBF8F3] hover:bg-[#3F2E27] active:scale-95"
                              }`}
                              aria-label={`Add ${product.name} to bag`}
                            >
                              {isAdded ? (
                                <>
                                  <Check size={14} />
                                  <span>Added</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingBag size={14} />
                                  <span>Add</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <Link
                              href={`/shop/${product.slug}`}
                              className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-[#E9DFD1] text-[#2E211C] hover:bg-[#2E211C] hover:text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.03em] transition-colors shrink-0 whitespace-nowrap"
                            >
                              View
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Floating Right Arrow (Tablet & Desktop) */}
          <button
            onClick={() => scrollCarousel("right")}
            disabled={!canScrollRight}
            aria-label="Scroll right"
            className={`hidden md:flex absolute -right-3 lg:-right-5 top-[42%] -translate-y-1/2 z-20 w-10 h-10 lg:w-11 lg:h-11 rounded-full bg-[#FBF8F3]/95 border border-[#A07C52]/45 text-[#2E211C] items-center justify-center shadow-md transition-all cursor-pointer ${
              !canScrollRight ? "opacity-0 pointer-events-none" : "opacity-100 hover:bg-[#2E211C] hover:text-[#FBF8F3] hover:border-[#2E211C] hover:scale-105 active:scale-95"
            }`}
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Carousel Visual Progress Indicator & Footer CTA */}
        <div className="mt-4 sm:mt-5 pt-3 border-t border-[#A07C52]/25 flex flex-col items-center justify-center gap-3 text-center 2xl:flex-row 2xl:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-24 sm:w-36 h-1.5 sm:h-1 bg-[#E9DFD1] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#2E211C] rounded-full transition-all duration-150"
                style={{
                  width: `${Math.max(25, 25 + scrollProgress * 75)}%`,
                }}
              />
            </div>
            <span className="text-sm font-sans font-medium text-[#2E211C]">
              Showing {sortedProducts.length} perfumes · Swipe or use arrows
            </span>
          </div>

          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 sm:px-7 sm:py-2.5 rounded-full bg-[#2E211C] text-[#FBF8F3] hover:bg-[#3F2E27] text-sm font-sans font-semibold tracking-[0.04em] uppercase transition-colors duration-200"
          >
            <span>View All Perfumes ({products.length})</span>
            <ArrowRight size={14} className="text-[#FBF8F3]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
