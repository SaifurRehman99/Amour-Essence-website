"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, Sparkles } from "lucide-react";

const CATEGORIES = [
  {
    id: "men",
    title: "For Men",
    subtitle: "Men's Collection",
    description: "Bold woody, smoky, and fresh citrus scents created to leave a powerful impression.",
    href: "/shop?gender=men",
    image: "/alpha-rush-cinematic.webp",
    accords: ["Smoked Cedar", "Royal Oud", "Crisp Grapefruit"],
    tag: "Woody · Citrus",
  },
  {
    id: "women",
    title: "For Women",
    subtitle: "Women's Collection",
    description: "Elegant florals, rich berries, and warm vanilla that create a captivating, sensual scent.",
    href: "/shop?gender=women",
    image: "/velora-1.webp",
    accords: ["Damask Rose", "Bitter Almond", "Bourbon Vanilla"],
    tag: "Floral · Velvet",
  },
  {
    id: "bundle",
    title: "Gift Sets & Pairs",
    subtitle: "Value Bundles",
    description: "Day-and-night luxury perfume pairs with special bundle savings and velvet gift boxes.",
    href: "/shop?gender=bundle",
    image: "/velora-2.webp",
    accords: ["Velora + Midnight Angel", "Executive Duos"],
    tag: "Up to 40% Off",
  },
  {
    id: "unisex",
    title: "Unisex Perfumes",
    subtitle: "For Everyone",
    description: "Rich blends of warm amber, exotic spices, and smooth woods that smell extraordinary on anyone.",
    href: "/shop?gender=unisex",
    image: "/ashborne-single.webp",
    accords: ["Cardamom", "Incense", "Tonka Bean"],
    tag: "Handcrafted",
  },
];

export default function FragranceCategories() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const cards = cardsRef.current?.children;
      if (cards && cards.length > 0) {
        gsap.fromTo(
          cards,
          { autoAlpha: 0, y: 28, scale: 0.97 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            stagger: 0.08,
            ease: "power2.out",
            force3D: true,
            scrollTrigger: {
              trigger: cardsRef.current,
              start: "top 92%",
              once: true,
            },
          }
        );
      }

      // Subtle GPU-accelerated image parallax depth while scrolling
      const imgs = sectionRef.current?.querySelectorAll(".portal-img");
      imgs?.forEach((img) => {
        gsap.fromTo(
          img,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            force3D: true,
            scrollTrigger: {
              trigger: img.closest(".portal-card") || img,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.4,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="compartment-portals"
      className="relative w-full min-h-[90dvh] flex flex-col justify-center py-6 sm:py-10 lg:py-12 bg-[#E9DFD1] text-[#2E211C] border-t border-[#A07C52]/25 overflow-x-clip scroll-mt-0"
    >
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        {/* Header */}
        <div className="text-center max-w-2xl xl:max-w-3xl mx-auto mb-5 sm:mb-8 xl:mb-10">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 text-sm font-sans font-semibold tracking-[0.04em] text-[#2E211C] uppercase mb-1.5">
            <Sparkles size={14} className="text-[#A07C52]" />
            <span>Explore Fragrances</span>
          </div>
          <h2 className="font-serif text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-tight">
            Shop By <span className="italic font-serif font-bold text-[#2E211C]">Category</span>
          </h2>
          <p className="mt-2 sm:mt-3 text-base lg:text-lg text-[#2E211C] font-medium leading-relaxed">
            Discover handcrafted luxury fragrances designed for every occasion, mood, and style.
          </p>
        </div>

        {/* 4 Editorial Portals Grid: 2 columns on mobile, 4 columns on desktop */}
        <div
          ref={cardsRef}
          className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 xl:gap-8"
        >
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className="portal-card group relative flex flex-col rounded-2xl sm:rounded-3xl overflow-hidden bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-colors duration-300 shadow-md min-w-0"
            >
              {/* Image Frame */}
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#FBF8F3]">
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="portal-img w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />

                {/* Bottom Scrim Overlay for legible category title */}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2E211C]/90 via-[#2E211C]/45 to-transparent" />

                {/* Badge Tag on Image Top */}
                <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-4">
                  <span className="bg-[#2E211C]/90 border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.02em] px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-md sm:rounded-lg">
                    {cat.tag}
                  </span>
                </div>

                {/* Floating Arrow Icon Button */}
                <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#FBF8F3]/95 border border-[#A07C52]/40 flex items-center justify-center text-[#2E211C] group-hover:bg-[#2E211C] group-hover:text-[#FBF8F3] transition-colors duration-200">
                  <ArrowUpRight size={14} className="sm:w-4 sm:h-4" />
                </div>

                {/* Text Overlay on bottom of image */}
                <div className="absolute bottom-2.5 inset-x-2.5 sm:bottom-4 sm:inset-x-4">
                  <span className="text-sm font-sans font-semibold text-[#FBF8F3] uppercase tracking-[0.02em] block truncate">
                    {cat.subtitle}
                  </span>
                  <h3 className="font-sans text-base sm:text-xl lg:text-2xl font-bold text-[#FBF8F3] transition-colors mt-0.5 truncate">
                    {cat.title}
                  </h3>
                </div>
              </div>

              {/* Accords and Description Footer */}
              <div className="p-2.5 sm:p-5 flex flex-col justify-between flex-grow bg-[#FBF8F3] min-w-0">
                <p className="text-base text-[#2E211C] font-medium leading-snug line-clamp-2">
                  {cat.description}
                </p>

                <div className="mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-[#A07C52]/20 flex flex-wrap gap-1.5">
                  {cat.accords.slice(0, 2).map((accord, idx) => (
                    <span
                      key={idx}
                      className="text-sm font-sans font-medium text-[#2E211C] bg-[#E9DFD1] px-2 py-0.5 rounded truncate max-w-full"
                    >
                      {accord}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
