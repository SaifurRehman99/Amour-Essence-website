"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, ShieldCheck, Truck, Droplets, Award, ArrowRight } from "lucide-react";

export default function EditorialClosing() {
  const sectionRef = useRef<HTMLElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const quoteLineRef = useRef<HTMLSpanElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const pillarsRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  const handleOpenConsultant = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("open-fragrance-consultant", {
          detail: { message: "Hello! I am ready to explore the Amour Essence collection and choose my perfume." }
        })
      );
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { force3D: true },
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 92%",
          once: true,
        },
      });

      tl.fromTo(
        sealRef.current,
        { autoAlpha: 0, scale: 0.85 },
        { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(1.4)" }
      )
      .fromTo(
        quoteLineRef.current,
        { yPercent: 100, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: 0.65, ease: "power3.out" },
        "-=0.25"
      )
      .fromTo(
        descRef.current,
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" },
        "-=0.3"
      );

      const pillarCards = pillarsRef.current?.children;
      if (pillarCards) {
        tl.fromTo(
          pillarCards,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power2.out" },
          "-=0.25"
        );
      }

      tl.fromTo(
        ctaRef.current,
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" },
        "-=0.25"
      );

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section 
      ref={sectionRef}
      id="compartment-pledge"
      className="relative w-full min-h-[100dvh] flex flex-col justify-center py-6 sm:py-10 lg:py-14 bg-[#E9DFD1] text-[#2E211C] select-none border-t border-[#A07C52]/25 overflow-hidden scroll-mt-0"
    >
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 text-center">
        
        {/* Monogram Seal */}
        <div 
          ref={sealRef}
          className="inline-flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[#FBF8F3] border border-[#A07C52]/40 text-[#A07C52] shadow-sm mb-3.5 sm:mb-6"
        >
          <Sparkles size={20} className="text-[#A07C52]" />
        </div>

        {/* Editorial Statement with Masked Text Reveal */}
        <div className="max-w-3xl xl:max-w-4xl mx-auto">
          <span className="text-sm font-sans font-semibold tracking-[0.04em] uppercase text-[#2E211C] block mb-2 sm:mb-3">
            Our Quality Promise
          </span>
          <div className="overflow-hidden py-1">
            <span 
              ref={quoteLineRef}
              className="block font-serif text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-wide leading-tight"
            >
              &quot;A signature scent that defines your presence.&quot;
            </span>
          </div>
          <p 
            ref={descRef}
            className="mt-3 sm:mt-5 text-base 2xl:text-lg text-[#2E211C] font-medium leading-relaxed max-w-2xl 2xl:max-w-3xl mx-auto"
          >
            We believe true luxury should be long-lasting, authentic, and unforgettable. Every bottle of Amour Essence is crafted with 35% pure perfume oils to give you a distinctive scent that lasts all day.
          </p>
        </div>

        {/* 4 Pillars of Excellence Grid with Staggered Entrance */}
        <div 
          ref={pillarsRef}
          className="mt-6 sm:mt-10 xl:mt-12 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 xl:gap-8 text-left"
        >
          
          <div className="p-3.5 sm:p-6 xl:p-7 rounded-xl sm:rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-colors shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#E9DFD1] border border-[#A07C52]/35 flex items-center justify-center text-[#A07C52] mb-2.5 sm:mb-4 shrink-0">
                <Droplets size={17} />
              </div>
              <h3 className="font-sans text-base sm:text-lg lg:text-xl font-bold text-[#2E211C] leading-snug">35% Pure Oil</h3>
            </div>
            <p className="mt-1.5 sm:mt-2 text-base text-[#2E211C] font-medium leading-relaxed">
              High fragrance oil concentration ensuring your scent lasts 12+ hours.
            </p>
          </div>

          <div className="p-3.5 sm:p-6 xl:p-7 rounded-xl sm:rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-colors shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#E9DFD1] border border-[#A07C52]/35 flex items-center justify-center text-[#A07C52] mb-2.5 sm:mb-4 shrink-0">
                <Award size={17} />
              </div>
              <h3 className="font-sans text-base sm:text-lg lg:text-xl font-bold text-[#2E211C] leading-snug">Handcrafted Batches</h3>
            </div>
            <p className="mt-1.5 sm:mt-2 text-base text-[#2E211C] font-medium leading-relaxed">
              Carefully formulated in small quantities with premium fragrance ingredients.
            </p>
          </div>

          <div className="p-3.5 sm:p-6 xl:p-7 rounded-xl sm:rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-colors shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#E9DFD1] border border-[#A07C52]/35 flex items-center justify-center text-[#A07C52] mb-2.5 sm:mb-4 shrink-0">
                <ShieldCheck size={17} />
              </div>
              <h3 className="font-sans text-base sm:text-lg lg:text-xl font-bold text-[#2E211C] leading-snug">Luxury Gift Box</h3>
            </div>
            <p className="mt-1.5 sm:mt-2 text-base text-[#2E211C] font-medium leading-relaxed">
              Heavy crystal bottle presented in an elegant velvet gift box.
            </p>
          </div>

          <div className="p-3.5 sm:p-6 xl:p-7 rounded-xl sm:rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-colors shadow-sm flex flex-col justify-between">
            <div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#E9DFD1] border border-[#A07C52]/35 flex items-center justify-center text-[#A07C52] mb-2.5 sm:mb-4 shrink-0">
                <Truck size={17} />
              </div>
              <h3 className="font-sans text-base sm:text-lg lg:text-xl font-bold text-[#2E211C] leading-snug">Free Delivery</h3>
            </div>
            <p className="mt-1.5 sm:mt-2 text-base text-[#2E211C] font-medium leading-relaxed">
              Fast, free shipping with Cash on Delivery available across Pakistan.
            </p>
          </div>

        </div>

        {/* Closing Action CTAs */}
        <div 
          ref={ctaRef}
          className="mt-6 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md 2xl:max-w-lg mx-auto"
        >
          <Link
            href="/shop"
            className="w-full sm:w-auto px-7 py-3.5 sm:px-8 sm:py-4 rounded-full bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold text-sm tracking-[0.04em] uppercase transition-all duration-300 shadow-sm active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <span>Shop All Perfumes</span>
            <ArrowRight size={16} />
          </Link>

          <button
            onClick={handleOpenConsultant}
            className="w-full sm:w-auto px-6 py-3.5 sm:px-7 sm:py-4 rounded-full bg-[#FBF8F3] hover:bg-[#FBF8F3]/80 text-[#2E211C] border border-[#A07C52]/45 text-sm tracking-[0.04em] uppercase font-semibold transition-all duration-300 shadow-sm cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Sparkles size={16} className="text-[#A07C52]" />
            <span>Ask Scent Assistant</span>
          </button>
        </div>

      </div>
    </section>
  );
}
