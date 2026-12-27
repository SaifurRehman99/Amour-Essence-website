"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Product, isProductInStock } from "@/lib/supabase/products";

const DEFAULT_HERO_IMAGE =
  "/uploads/prod-cache-22222222-2222-2222-2222-222222222222-main-47b26c702e8b69e6.webp";
const FALLBACK_HERO_IMAGE = "/uploads/alpha-rush-cropped.webp";
const FINAL_FALLBACK_IMAGE =
  "/images/Gemini_Generated_Image_pauj6hpauj6hpauj_048acb5a.webp";

interface CinematicHeroProps {
  products?: Product[];
}

export default function CinematicHero({ products = [] }: CinematicHeroProps) {
  const heroProduct = useMemo(() => {
    if (!products || products.length === 0) return null;
    const inStock = products.filter((p) => isProductInStock(p));
    const pool = inStock.length > 0 ? inStock : products;
    return (
      pool.find((p) => p.slug === "alpha-rush") ||
      pool.find((p) => p.slug === "dominance") ||
      pool[0] ||
      null
    );
  }, [products]);

  const [imgSrc, setImgSrc] = useState<string>(DEFAULT_HERO_IMAGE);

  useEffect(() => {
    if (heroProduct?.image_url) {
      setImgSrc(heroProduct.image_url);
    }
  }, [heroProduct?.image_url]);

  const handleScrollToCollections = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const el = document.getElementById("collections");
    if (el) {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
    }
  };

  return (
    <section
      id="compartment-hero"
      className="relative w-full min-h-[100svh] lg:min-h-[min(92svh,760px)] xl:min-h-[min(92svh,860px)] 2xl:min-h-[min(90svh,980px)] flex items-center overflow-hidden bg-[linear-gradient(155deg,#E9DFD1_0%,#F6EFE5_45%,#FBF8F3_100%)] text-[#2E211C] border-b border-[#A07C52]/30 scroll-mt-0"
    >
      <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 xl:px-16 pt-[68px] pb-6 sm:pt-[84px] sm:pb-10 lg:pt-[92px] lg:pb-14 2xl:pt-[108px] 2xl:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-4 sm:gap-8 lg:gap-12 xl:gap-16">
          {/* Left column on large screens; below arch photo on phones */}
          <div className="order-2 lg:order-1 lg:col-span-7 flex flex-col items-center text-center lg:items-start lg:text-left">
            <div className="hero-fade-up-once inline-flex items-center gap-3 mb-2 sm:mb-4 lg:mb-5">
              <span className="w-7 sm:w-10 h-px bg-[#A07C52]" aria-hidden="true" />
              <span className="font-sans text-sm font-semibold uppercase tracking-[0.04em] text-[#2E211C]">
                Amour Essence
              </span>
              <span className="w-7 sm:w-10 h-px bg-[#A07C52] lg:hidden" aria-hidden="true" />
            </div>

            <h1 className="hero-fade-up-once-delay-1 font-serif font-bold text-[#2E211C] text-[2.15rem] min-[390px]:text-[2.45rem] sm:text-5xl md:text-[3.35rem] lg:text-[4rem] xl:text-[4.65rem] 2xl:text-[5.5rem] leading-[1.03] tracking-[-0.01em] max-w-xl xl:max-w-2xl [text-wrap:balance]">
              A scent they&rsquo;ll remember
            </h1>

            <p className="hero-fade-up-once-delay-2 mt-2 sm:mt-4 lg:mt-6 font-sans font-medium text-base sm:text-lg 2xl:text-xl text-[#2E211C] leading-relaxed max-w-md lg:max-w-lg 2xl:max-w-xl">
              Balanced, long-wearing fragrances crafted in small batches for every presence.
            </p>

            <div className="hero-fade-up-once-delay-3 mt-4 sm:mt-7 lg:mt-9 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center px-7 py-3 sm:px-8 sm:py-3.5 rounded-full bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-sans font-semibold text-base transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E211C]"
              >
                Shop now
              </Link>

              <a
                href="#collections"
                onClick={handleScrollToCollections}
                className="inline-flex items-center gap-2 py-2 font-sans font-semibold text-base text-[#2E211C] border-b border-[#A07C52] hover:border-[#2E211C] transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2E211C]"
              >
                <span>Explore collection</span>
                <ArrowRight size={16} className="text-[#A07C52] shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right column on large screens; on top on phones */}
          <div className="order-1 lg:order-2 lg:col-span-5 flex justify-center lg:justify-center xl:justify-end lg:pr-10 xl:pr-12">
            <div className="relative w-[min(45vw,25svh)] min-w-[144px] sm:min-w-0 sm:w-[260px] md:w-[290px] lg:w-[330px] xl:w-[390px] 2xl:w-[460px] aspect-[4/5] rounded-t-[999px] rounded-b-xl border border-[#A07C52]/65 bg-[#FBF8F3] overflow-hidden shadow-[0_24px_56px_-28px_rgba(46,33,28,0.2)]">
              <img
                src={imgSrc}
                alt={`${heroProduct?.name || "Alpha Rush"} bottle`}
                fetchPriority="high"
                loading="eager"
                decoding="sync"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackStage) {
                    img.dataset.fallbackStage = "1";
                    setImgSrc(FALLBACK_HERO_IMAGE);
                  } else if (img.dataset.fallbackStage === "1") {
                    img.dataset.fallbackStage = "2";
                    setImgSrc(FINAL_FALLBACK_IMAGE);
                  }
                }}
                className="hero-photo-zoom-once w-full h-full object-cover object-[50%_82%] origin-[50%_68%] transform-gpu"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
