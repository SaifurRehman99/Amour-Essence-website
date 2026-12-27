"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

interface Compartment {
  id: string;
  num: string;
  title: string;
  shortLabel: string;
}

const COMPARTMENTS: Compartment[] = [
  { id: "compartment-hero", num: "01", title: "Welcome", shortLabel: "Welcome" },
  { id: "compartment-heritage", num: "02", title: "Our Story & Craft", shortLabel: "Story" },
  { id: "compartment-wardrobe", num: "03", title: "Signature Collection", shortLabel: "Collection" },
  { id: "compartment-portals", num: "04", title: "Shop By Category", shortLabel: "Categories" },
  { id: "compartment-compass", num: "05", title: "Find Your Scent", shortLabel: "Finder" },
  { id: "compartment-pledge", num: "06", title: "Our Quality Promise", shortLabel: "Promise" },
];

export default function CompartmentNavigator() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Zero-reflow IntersectionObserver instead of synchronous offsetTop/offsetHeight reads on every scroll pixel
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = COMPARTMENTS.findIndex((c) => c.id === entry.target.id);
            if (idx !== -1) {
              setActiveIdx(idx);
            }
          }
        }
      },
      {
        rootMargin: "-40% 0px -40% 0px",
        threshold: 0,
      }
    );

    COMPARTMENTS.forEach((comp) => {
      const el = document.getElementById(comp.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToCompartment = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleNextCompartment = () => {
    const nextIdx = (activeIdx + 1) % COMPARTMENTS.length;
    scrollToCompartment(COMPARTMENTS[nextIdx].id);
  };

  if (!mounted) return null;

  return (
    <>
      {/* 1. DESKTOP & LAPTOP RIGHT-SIDE LUXURY COMPARTMENT RAIL */}
      <nav
        aria-label="Compartment Navigation"
        className="hidden lg:flex fixed right-3 xl:right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-3.5 bg-[#FBF8F3]/95 border border-[#A07C52]/35 px-2.5 py-4 rounded-full backdrop-blur-md shadow-md"
      >
        {COMPARTMENTS.map((comp, idx) => {
          const isActive = activeIdx === idx;
          return (
            <button
              key={comp.id}
              onClick={() => scrollToCompartment(comp.id)}
              className="group relative flex items-center justify-center p-1 cursor-pointer focus:outline-none"
              aria-label={`Scroll to ${comp.title}`}
            >
              <div className="absolute right-8 px-3 py-1 rounded-md bg-[#2E211C] border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-sans font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 shadow-lg tracking-[0.02em]">
                <span className="text-[#FBF8F3] font-semibold mr-1">{comp.num}</span> {comp.title}
              </div>

              <div
                className={`transition-all duration-300 rounded-full ${
                  isActive
                    ? "w-2.5 h-6 bg-[#2E211C]"
                    : "w-2 h-2 bg-[#A07C52]/35 hover:bg-[#2E211C]/70 group-hover:scale-125"
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* 2. MOBILE COMPACT COMPARTMENT PILL */}
      <div className="hidden">
        <button
          onClick={handleNextCompartment}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FBF8F3]/95 border border-[#A07C52]/40 text-[#2E211C] shadow-md text-sm font-sans font-semibold tracking-[0.02em] active:scale-95 transition-transform cursor-pointer"
        >
          <span className="text-[#2E211C] font-semibold">{COMPARTMENTS[activeIdx].num}</span>
          <span className="text-[#2E211C]">/ 06</span>
          <span className="text-[#2E211C] truncate max-w-[95px]">{COMPARTMENTS[activeIdx].shortLabel}</span>
          <ChevronDown size={14} className="text-[#2E211C]" />
        </button>
      </div>
    </>
  );
}
