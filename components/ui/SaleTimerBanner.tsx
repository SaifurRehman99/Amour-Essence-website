"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, Clock, ArrowRight } from "lucide-react";
import Link from "next/link";

// 4 hours in milliseconds
const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

interface TimeLeft {
  hours: number;
  minutes: number;
  seconds: number;
}

export default function SaleTimerBanner() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ hours: 3, minutes: 59, seconds: 59 });
  const [mounted, setMounted] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);

    const updateTimer = () => {
      const now = Date.now();
      const msRemainingInCycle = FOUR_HOURS_MS - (now % FOUR_HOURS_MS);

      const totalSeconds = Math.max(0, Math.floor(msRemainingInCycle / 1000));
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeLeft({ hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !bannerRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        bannerRef.current,
        { autoAlpha: 0, y: 18 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.55,
          ease: "power2.out",
          force3D: true,
          scrollTrigger: {
            trigger: bannerRef.current,
            start: "top 95%",
            once: true,
          },
        }
      );
    }, bannerRef);
    return () => ctx.revert();
  }, []);

  const formatDigit = (num: number) => num.toString().padStart(2, "0");

  return (
    <div ref={bannerRef} className="relative w-full bg-[#E9DFD1] border-y border-[#A07C52]/35 overflow-hidden py-2.5 sm:py-3.5 px-4 sm:px-6 lg:px-10 xl:px-12 z-20">
      <div className="w-full max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 items-center gap-2.5 sm:gap-4 relative z-10">
        {/* Left Side: Sale Announcement */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 justify-center md:justify-start text-center md:text-left">
          <div className="flex items-center gap-1.5 px-3 py-1 sm:py-1.5 rounded-full bg-[#2E211C] border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-semibold tracking-[0.04em] uppercase shadow-sm whitespace-nowrap">
            <Sparkles size={13} className="text-[#A07C52] shrink-0" />
            <span>25% OFF PRIVATE SALE</span>
          </div>
          <p className="text-base text-[#2E211C] font-medium hidden xl:inline">
            Complimentary 25% discount automatically applied at checkout.
          </p>
        </div>

        {/* Center: Countdown Timer */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3">
          <div className="flex items-center gap-1.5 text-sm text-[#2E211C] font-semibold tracking-normal whitespace-nowrap">
            <Clock size={14} className="text-[#A07C52] shrink-0" />
            <span>Special Offer Ends In:</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 font-sans tabular-nums">
            <div className="flex flex-col items-center">
              <span className="bg-[#FBF8F3] border border-[#A07C52]/40 text-[#2E211C] text-base sm:text-lg lg:text-xl font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl min-w-[44px] sm:min-w-[50px] text-center">
                {mounted ? formatDigit(timeLeft.hours) : "03"}
              </span>
              <span className="text-sm text-[#2E211C] font-medium mt-0.5">Hours</span>
            </div>

            <span className="text-[#2E211C] font-bold text-base sm:text-lg pb-5">:</span>

            <div className="flex flex-col items-center">
              <span className="bg-[#FBF8F3] border border-[#A07C52]/40 text-[#2E211C] text-base sm:text-lg lg:text-xl font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl min-w-[44px] sm:min-w-[50px] text-center">
                {mounted ? formatDigit(timeLeft.minutes) : "59"}
              </span>
              <span className="text-sm text-[#2E211C] font-medium mt-0.5">Mins</span>
            </div>

            <span className="text-[#2E211C] font-bold text-base sm:text-lg pb-5">:</span>

            <div className="flex flex-col items-center">
              <span className="bg-[#FBF8F3] border border-[#A07C52]/40 text-[#2E211C] text-base sm:text-lg lg:text-xl font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl min-w-[44px] sm:min-w-[50px] text-center">
                {mounted ? formatDigit(timeLeft.seconds) : "59"}
              </span>
              <span className="text-sm text-[#2E211C] font-medium mt-0.5">Secs</span>
            </div>
          </div>
        </div>

        {/* Right Side: CTA button */}
        <div className="flex items-center justify-center md:justify-end">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold px-5 py-2 sm:py-2.5 rounded-full bg-[#2E211C] text-[#FBF8F3] hover:bg-[#3F2E27] transition-colors duration-200 uppercase tracking-[0.04em] shadow-sm whitespace-nowrap"
          >
            <span>Shop Now</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
