"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, Compass, ShoppingBag } from "lucide-react";
import { Product, isProductInStock, getFallbackProductImage } from "@/lib/supabase/products";
import { calculatePricing } from "@/lib/utils/pricing";
import { useCartStore } from "@/store/useCartStore";

interface OlfactoryCompassProps {
  products: Product[];
}

const ACCORDS = [
  {
    id: "woody",
    label: "Woody & Smoky Oud",
    tagline: "Bold, confident evening depth",
    description: "Commanding woody, smoky, and peppery accords grounded by smooth amber and noble woods.",
    searchTerms: ["woody", "oud", "pepper", "cedar", "alpha rush"],
    featuredSlug: "alpha-rush",
  },
  {
    id: "citrus",
    label: "Fresh Citrus & Clean",
    tagline: "Crisp, energizing all-day freshness",
    description: "Invigorating Mediterranean citrus and fresh marine sea breeze balanced by crisp aromatics and refined cedarwood.",
    searchTerms: ["citrus", "fresh", "marine", "aquatic", "zenith force"],
    featuredSlug: "zenith-force",
  },
  {
    id: "floral",
    label: "Sweet Florals & Vanilla",
    tagline: "Warm, sensual & unforgettable",
    description: "Night-blooming jasmine, delicate rose, romantic sweetness, and rich bourbon vanilla.",
    searchTerms: ["floral", "vanilla", "jasmine", "rose", "sweet", "velora"],
    featuredSlug: "velora",
  },
  {
    id: "bundles",
    label: "Perfume Sets & Bundles",
    tagline: "Day-to-night luxury perfume pairs",
    description: "Curated dual perfume sets covering daytime freshness and evening allure at exclusive bundle savings.",
    searchTerms: ["bundle", "set", "duo"],
    featuredSlug: "luxury-fragrance-duo",
  },
];

export default function OlfactoryCompass({ products }: OlfactoryCompassProps) {
  const [activeAccord, setActiveAccord] = useState(ACCORDS[0]);
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const compassBoxRef = useRef<HTMLDivElement>(null);

  const { addItem, openCart } = useCartStore();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      if (headerRef.current) {
        gsap.fromTo(
          headerRef.current,
          { autoAlpha: 0, y: 24 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.55,
            ease: "power2.out",
            force3D: true,
            scrollTrigger: {
              trigger: headerRef.current,
              start: "top 92%",
              once: true,
            },
          }
        );
      }

      if (compassBoxRef.current) {
        gsap.fromTo(
          compassBoxRef.current,
          { autoAlpha: 0, y: 28, scale: 0.98 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            ease: "power2.out",
            force3D: true,
            scrollTrigger: {
              trigger: compassBoxRef.current,
              start: "top 90%",
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Find matching product in catalog
  const matchingProduct = products.find((p) => {
    return p.slug === activeAccord.featuredSlug || p.id === activeAccord.featuredSlug;
  }) || products.find((p) => {
    if (activeAccord.id === "bundles") {
      return p.is_bundle || (p.gender || "").toLowerCase() === "bundle" || p.slug.includes("duo") || p.slug.includes("set");
    }
    return p.name.toLowerCase().includes(activeAccord.featuredSlug.replace("-", " "));
  }) || products[0];

  const handleConsultantWithAccord = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("open-fragrance-consultant", {
          detail: { message: `I am interested in ${activeAccord.label} fragrances (${activeAccord.tagline}). Could you guide me on which Amour Essence perfume matches my style?` }
        })
      );
    }
  };

  const handleQuickAdd = (p: Product) => {
    if (!isProductInStock(p)) return;
    const isBundle = p.is_bundle || (p.gender || "").toLowerCase() === "bundle";
    const pricing = calculatePricing(p.price);
    addItem({
      id: p.id,
      slug: p.slug,
      name: p.name,
      price: pricing.discountedPrice,
      size: isBundle ? "Curated Bundle Set" : "50ml",
      image_url: p.image_url,
      quantity: 1,
    });
    openCart();
  };

  return (
    <section 
      ref={sectionRef} 
      id="compartment-compass"
      className="relative w-full min-h-[100dvh] flex flex-col justify-center py-6 sm:py-10 lg:py-12 bg-[#FBF8F3] text-[#2E211C] select-none border-t border-[#A07C52]/25 overflow-hidden scroll-mt-0"
    >
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        
        {/* Header */}
        <div ref={headerRef} className="text-center max-w-2xl xl:max-w-3xl mx-auto mb-5 sm:mb-8 xl:mb-10">
          <div className="inline-flex items-center gap-2 text-sm font-sans font-semibold tracking-[0.04em] text-[#2E211C] uppercase mb-1.5 sm:mb-2">
            <Compass size={15} className="text-[#A07C52]" />
            <span>Interactive Scent Finder</span>
          </div>
          <h2 className="font-serif text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-tight">
            Find Your <span className="italic font-serif font-bold text-[#2E211C]">Secret Scent</span>
          </h2>
          <p className="mt-1.5 sm:mt-2 text-base lg:text-lg text-[#2E211C] font-medium leading-relaxed">
            Choose your favorite scent style to see our recommended perfume match.
          </p>
        </div>

        {/* 2-Column Interactive Compass Container */}
        <div ref={compassBoxRef} className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 lg:gap-10 xl:gap-12 2xl:gap-16 items-center bg-[#E9DFD1]/70 border border-[#A07C52]/35 rounded-2xl sm:rounded-3xl p-4 sm:p-7 lg:p-9 xl:p-12 shadow-lg">
          
          {/* Left Column: Accord Selection Buttons (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-2.5 sm:gap-3.5">
            <span className="text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#2E211C] mb-1 text-center lg:text-left">
              Choose Your Scent Preference
            </span>

            {ACCORDS.map((accord) => {
              const isSelected = activeAccord.id === accord.id;
              return (
                <button
                  key={accord.id}
                  onClick={() => setActiveAccord(accord)}
                  className={`w-full text-left p-3.5 sm:p-5 rounded-xl sm:rounded-2xl transition-all duration-300 cursor-pointer border ${
                    isSelected
                      ? "bg-[#2E211C] border-[#2E211C]"
                      : "bg-[#FBF8F3] border-[#A07C52]/25 hover:border-[#A07C52]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`font-sans text-base sm:text-xl font-bold tracking-tight ${
                      isSelected ? "text-[#FBF8F3]" : "text-[#2E211C]"
                    }`}>
                      {accord.label}
                    </h3>
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isSelected ? "bg-[#A07C52]" : "bg-[#A07C52]/35"}`} />
                  </div>
                  <p className={`text-sm font-sans font-semibold tracking-[0.02em] mt-1 ${
                    isSelected ? "text-[#FBF8F3]" : "text-[#2E211C]"
                  }`}>
                    {accord.tagline}
                  </p>
                  <p className={`text-base font-medium mt-1.5 leading-relaxed line-clamp-2 sm:line-clamp-none ${
                    isSelected ? "text-[#FBF8F3]" : "text-[#2E211C]"
                  }`}>
                    {accord.description}
                  </p>
                </button>
              );
            })}

            <div className="mt-2 sm:mt-4 pt-3 sm:pt-4 border-t border-[#A07C52]/25 flex items-center justify-between gap-2">
              <span className="text-sm text-[#2E211C] font-medium">
                Need help deciding?
              </span>
              <button
                onClick={handleConsultantWithAccord}
                className="inline-flex items-center gap-1.5 text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] cursor-pointer py-1"
              >
                <Sparkles size={14} className="text-[#A07C52]" />
                <span>Ask Scent Assistant</span>
              </button>
            </div>
          </div>

          {/* Right Column: Live Matching Perfume Preview */}
          <div className="lg:col-span-6 bg-[#FBF8F3] border border-[#A07C52]/30 rounded-xl sm:rounded-2xl p-4 sm:p-8 xl:p-10 flex flex-col justify-between min-h-[280px] sm:min-h-[320px] xl:min-h-[380px]">
            <div>
              <div className="flex items-center justify-between text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] pb-3 border-b border-[#A07C52]/20">
                <span>Recommended Perfume</span>
                <span>35% Pure Oil</span>
              </div>

              <AnimatePresence mode="wait">
                {matchingProduct ? (
                  <motion.div
                    key={matchingProduct.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="mt-4 sm:mt-6 flex flex-col sm:flex-row gap-4 sm:gap-6 xl:gap-8 items-center justify-center"
                  >
                    {/* Bottle Image */}
                    <div className="relative w-28 min-[390px]:w-32 sm:w-44 lg:w-48 xl:w-56 2xl:w-64 aspect-square rounded-xl sm:rounded-2xl overflow-hidden border border-[#A07C52]/30 bg-[#FBF8F3] shrink-0 p-2 mx-auto sm:mx-0">
                      <img
                        src={matchingProduct.image_url || getFallbackProductImage(matchingProduct)}
                        alt={matchingProduct.name}
                        className="w-full h-full object-contain"
                        loading="eager"
                        decoding="async"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackApplied) return;
                          img.dataset.fallbackApplied = "1";
                          img.src = getFallbackProductImage(matchingProduct);
                        }}
                      />
                    </div>

                    {/* Bottle Details */}
                    <div className="flex flex-col text-center sm:text-left min-w-0 flex-1">
                      <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em]">
                        {matchingProduct.fragrance_family}
                      </span>
                      <h4 className="font-sans text-xl sm:text-2xl font-bold text-[#2E211C] mt-1 truncate">
                        {matchingProduct.name}
                      </h4>
                      <p className="text-base text-[#2E211C] font-medium mt-1.5 line-clamp-2 sm:line-clamp-3 leading-relaxed">
                        {matchingProduct.description}
                      </p>

                      <div className="mt-3 sm:mt-4 flex items-center justify-center sm:justify-start gap-2.5 sm:gap-3">
                        <span className="font-sans text-lg sm:text-xl 2xl:text-2xl font-bold text-[#2E211C] tabular-nums">
                          Rs. {calculatePricing(matchingProduct.price).discountedPrice.toLocaleString()}
                        </span>
                        {(matchingProduct.compare_at_price || calculatePricing(matchingProduct.price).originalPrice > calculatePricing(matchingProduct.price).discountedPrice) && (
                          <span className="font-sans text-sm text-[#2E211C] line-through tabular-nums font-medium">
                            Rs. {(matchingProduct.compare_at_price || calculatePricing(matchingProduct.price).originalPrice).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="py-10 text-center text-[#2E211C] font-medium text-base">
                    Loading recommendation...
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Actions for matching perfume */}
            {matchingProduct && (
              <div className="mt-5 sm:mt-8 pt-4 sm:pt-5 border-t border-[#A07C52]/20 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3">
                <Link
                  href={`/shop/${matchingProduct.slug}`}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-[#E9DFD1] hover:bg-[#E9DFD1]/80 text-[#2E211C] text-center text-sm font-semibold uppercase tracking-[0.04em] transition-colors border border-[#A07C52]/40"
                >
                  View Details
                </Link>

                <button
                  onClick={() => handleQuickAdd(matchingProduct)}
                  className="w-full sm:flex-1 py-3 rounded-xl bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] text-center text-sm font-semibold uppercase tracking-[0.04em] transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag size={15} />
                  <span>Add to Bag</span>
                </button>
              </div>
            )}

          </div>

        </div>

      </div>
    </section>
  );
}
