"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, Shield, ChevronLeft, ChevronRight } from "lucide-react";

export default function PinnedStorytelling() {
  const triggerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Chapter text wrappers (Desktop)
  const ch1WrapRef = useRef<HTMLDivElement>(null);
  const ch2WrapRef = useRef<HTMLDivElement>(null);
  const ch3WrapRef = useRef<HTMLDivElement>(null);

  // Image frames & inner images (Desktop)
  const imgFrame1Ref = useRef<HTMLDivElement>(null);
  const imgFrame2Ref = useRef<HTMLDivElement>(null);
  const imgFrame3Ref = useRef<HTMLDivElement>(null);
  const img1Ref = useRef<HTMLImageElement>(null);
  const img2Ref = useRef<HTMLImageElement>(null);
  const img3Ref = useRef<HTMLImageElement>(null);

  // Mobile refs
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const mobileCard1Ref = useRef<HTMLDivElement>(null);
  const mobileCard2Ref = useRef<HTMLDivElement>(null);
  const mobileCard3Ref = useRef<HTMLDivElement>(null);
  const mobileProgressRef = useRef<HTMLDivElement>(null);

  // Desktop progress line
  const progressLineRef = useRef<HTMLDivElement>(null);

  // State
  const [activeChapter, setActiveChapter] = useState(1);
  const [mobileChapter, setMobileChapter] = useState(1);

  // Internal refs to track navigation, pinning, and debounce gestures without state race conditions
  const currentChapterRef = useRef(1);
  const lastGestureTimeRef = useRef(0);
  const isNavigatingRef = useRef(false);
  const isPinnedRef = useRef(false);

  // Chapter Transition Engine (Desktop & Mobile)
  const goToChapter = useCallback((targetChapter: number, instant: boolean = false) => {
    if (targetChapter < 1 || targetChapter > 3) return;

    currentChapterRef.current = targetChapter;
    setActiveChapter(targetChapter);
    setMobileChapter(targetChapter);

    const isReduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = instant ? 0 : (isReduced ? 0.05 : 0.6);

    // ==========================================
    // 1. DESKTOP TRANSITIONS
    // ==========================================
    const textWraps = [ch1WrapRef.current, ch2WrapRef.current, ch3WrapRef.current];
    textWraps.forEach((wrap, idx) => {
      if (!wrap) return;
      const chNum = idx + 1;
      if (chNum === targetChapter) {
        gsap.to(wrap, {
          autoAlpha: 1,
          y: 0,
          duration,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else {
        const yOffset = chNum < targetChapter ? -30 : 30;
        gsap.to(wrap, {
          autoAlpha: 0,
          y: yOffset,
          duration: duration * 0.75,
          ease: "power2.in",
          overwrite: "auto",
        });
      }
    });

    // Image frame curtain reveal clip paths
    if (imgFrame2Ref.current) {
      if (targetChapter >= 2) {
        gsap.to(imgFrame2Ref.current, {
          clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
          duration,
          ease: "power3.inOut",
          overwrite: "auto",
        });
        if (img2Ref.current) {
          gsap.to(img2Ref.current, { scale: 1, duration, ease: "power2.out", overwrite: "auto" });
        }
      } else {
        gsap.to(imgFrame2Ref.current, {
          clipPath: "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)",
          duration,
          ease: "power3.inOut",
          overwrite: "auto",
        });
        if (img2Ref.current) {
          gsap.to(img2Ref.current, { scale: 1.08, duration, ease: "power2.out", overwrite: "auto" });
        }
      }
    }

    if (imgFrame3Ref.current) {
      if (targetChapter === 3) {
        gsap.to(imgFrame3Ref.current, {
          clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
          duration,
          ease: "power3.inOut",
          overwrite: "auto",
        });
        if (img3Ref.current) {
          gsap.to(img3Ref.current, { scale: 1, duration, ease: "power2.out", overwrite: "auto" });
        }
      } else {
        gsap.to(imgFrame3Ref.current, {
          clipPath: "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)",
          duration,
          ease: "power3.inOut",
          overwrite: "auto",
        });
        if (img3Ref.current) {
          gsap.to(img3Ref.current, { scale: 1.08, duration, ease: "power2.out", overwrite: "auto" });
        }
      }
    }

    // Desktop Vertical Progress Indicator
    if (progressLineRef.current) {
      const scaleMap = [0, 0.22, 0.62, 1.0];
      gsap.to(progressLineRef.current, {
        scaleY: scaleMap[targetChapter] || 0.22,
        duration,
        ease: "power2.out",
        overwrite: "auto",
      });
    }

    // ==========================================
    // 2. MOBILE TRANSITIONS (Fast & Fluid)
    // ==========================================
    const mobileCards = [mobileCard1Ref.current, mobileCard2Ref.current, mobileCard3Ref.current];
    mobileCards.forEach((card, idx) => {
      if (!card) return;
      const chNum = idx + 1;
      if (chNum === targetChapter) {
        gsap.to(card, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: instant ? 0 : 0.4,
          ease: "power2.out",
          overwrite: "auto",
        });
        card.style.pointerEvents = "auto";
      } else {
        const yOffset = chNum < targetChapter ? -20 : 20;
        gsap.to(card, {
          autoAlpha: 0,
          y: yOffset,
          scale: 0.96,
          duration: instant ? 0 : 0.35,
          ease: "power2.inOut",
          overwrite: "auto",
        });
        card.style.pointerEvents = "none";
      }
    });

    // Mobile Horizontal Progress Track
    if (mobileProgressRef.current) {
      const scaleMap = [0, 0.25, 0.65, 1.0];
      gsap.to(mobileProgressRef.current, {
        scaleX: scaleMap[targetChapter] || 0.25,
        duration: instant ? 0 : 0.4,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, []);

  // Handle discrete scroll gesture on Desktop/Laptop:
  // "while scrolling it should stop at chapters area
  // one scroll one chapter skipped (Chapter 1 -> Chapter 2)
  // second scroll second chater (Chapter 2 -> Chapter 3)
  // third scroll third chapter like that when all 3 chapters are done move down."
  const handleScrollGesture = useCallback((direction: 1 | -1, e?: Event) => {
    const now = Date.now();
    // 600ms cooldown: absorbs high-frequency mouse wheel ticks and trackpad inertia
    if (now - lastGestureTimeRef.current < 600 || isNavigatingRef.current) {
      if (e && e.cancelable) e.preventDefault();
      return;
    }

    const current = currentChapterRef.current;

    if (direction === 1) {
      // SCROLL DOWN
      if (current === 1) {
        if (e && e.cancelable) e.preventDefault();
        lastGestureTimeRef.current = now;
        goToChapter(2);
      } else if (current === 2) {
        if (e && e.cancelable) e.preventDefault();
        lastGestureTimeRef.current = now;
        goToChapter(3);
      } else if (current === 3) {
        // When all 3 chapters are done move down!
        if (e && e.cancelable) e.preventDefault();
        lastGestureTimeRef.current = now;
        isNavigatingRef.current = true;
        isPinnedRef.current = false;

        const lenis = (window as any).__amour_lenis;
        if (lenis) {
          lenis.start();
          lenis.scrollTo("#compartment-wardrobe", { duration: 1.0 });
        } else {
          const target = document.getElementById("compartment-wardrobe");
          target?.scrollIntoView({ behavior: "smooth" });
        }

        setTimeout(() => {
          isNavigatingRef.current = false;
        }, 850);
      }
    } else {
      // SCROLL UP
      if (current === 3) {
        if (e && e.cancelable) e.preventDefault();
        lastGestureTimeRef.current = now;
        goToChapter(2);
      } else if (current === 2) {
        if (e && e.cancelable) e.preventDefault();
        lastGestureTimeRef.current = now;
        goToChapter(1);
      } else if (current === 1) {
        // Chapter 1 moving up: glide back to Hero
        if (e && e.cancelable) e.preventDefault();
        lastGestureTimeRef.current = now;
        isNavigatingRef.current = true;
        isPinnedRef.current = false;

        const lenis = (window as any).__amour_lenis;
        if (lenis) {
          lenis.start();
          lenis.scrollTo("#compartment-hero", { duration: 1.0 });
        } else {
          const target = document.getElementById("compartment-hero");
          target?.scrollIntoView({ behavior: "smooth" });
        }

        setTimeout(() => {
          isNavigatingRef.current = false;
        }, 850);
      }
    }
  }, [goToChapter]);

  // Setup Gesture Listeners & MatchMedia Tracking
  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    // Initial Visual Mount Setup
    gsap.set(ch1WrapRef.current, { autoAlpha: 1, y: 0 });
    gsap.set([ch2WrapRef.current, ch3WrapRef.current], { autoAlpha: 0, y: 30 });

    gsap.set(imgFrame1Ref.current, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", autoAlpha: 1 });
    gsap.set(imgFrame2Ref.current, { clipPath: "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)", autoAlpha: 1 });
    gsap.set(imgFrame3Ref.current, { clipPath: "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)", autoAlpha: 1 });

    gsap.set(img1Ref.current, { scale: 1 });
    gsap.set([img2Ref.current, img3Ref.current], { scale: 1.08 });

    gsap.set(mobileCard1Ref.current, { autoAlpha: 1, y: 0, scale: 1 });
    gsap.set(mobileCard2Ref.current, { autoAlpha: 0, y: 20, scale: 0.96 });
    gsap.set(mobileCard3Ref.current, { autoAlpha: 0, y: 20, scale: 0.96 });

    if (progressLineRef.current) gsap.set(progressLineRef.current, { scaleY: 0.22 });
    if (mobileProgressRef.current) gsap.set(mobileProgressRef.current, { scaleX: 0.25 });

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      // Desktop / Laptop Only: Pin section when scrolling reaches "Our Story & Craft"
      // Steps 1 scroll = 1 chapter without ever interfering with mobile touch scrolling
      const pinTrigger = ScrollTrigger.create({
        trigger: triggerRef.current,
        start: "top top",
        end: "+=1600",
        pin: true,
        pinSpacing: true,
        anticipatePin: 1,
        onEnter: () => {
          isPinnedRef.current = true;
          currentChapterRef.current = 1;
          goToChapter(1, true);
          const lenis = (window as any).__amour_lenis;
          lenis?.stop();
        },
        onEnterBack: () => {
          isPinnedRef.current = true;
          currentChapterRef.current = 3;
          goToChapter(3, true);
          const lenis = (window as any).__amour_lenis;
          lenis?.stop();
        },
        onLeave: () => {
          isPinnedRef.current = false;
          const lenis = (window as any).__amour_lenis;
          lenis?.start();
        },
        onLeaveBack: () => {
          isPinnedRef.current = false;
          const lenis = (window as any).__amour_lenis;
          lenis?.start();
        },
      });

      const isSectionActive = () => {
        if (isPinnedRef.current) return true;
        if (!triggerRef.current) return false;
        const rect = triggerRef.current.getBoundingClientRect();
        return Math.abs(rect.top) <= 60 && rect.bottom >= window.innerHeight * 0.6;
      };

      const onWheel = (e: WheelEvent) => {
        if (!isSectionActive()) return;
        if (e.cancelable) e.preventDefault();
        if (Math.abs(e.deltaY) < 10) return;
        const direction = e.deltaY > 0 ? 1 : -1;
        handleScrollGesture(direction, e);
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (!isSectionActive()) return;
        if (["ArrowDown", "PageDown", " "].includes(e.key)) {
          if (e.cancelable) e.preventDefault();
          handleScrollGesture(1, e);
        } else if (["ArrowUp", "PageUp"].includes(e.key)) {
          if (e.cancelable) e.preventDefault();
          handleScrollGesture(-1, e);
        }
      };

      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("keydown", onKeyDown);

      return () => {
        pinTrigger.kill();
        const lenis = (window as any).__amour_lenis;
        lenis?.start();
        window.removeEventListener("wheel", onWheel);
        window.removeEventListener("keydown", onKeyDown);
      };
    });

    mm.add("(max-width: 1023px)", () => {
      // Mobile / Tablet (< 1024px):
      // Scroll-driven sticky storytelling using native CSS position:sticky + lightweight ScrollTrigger
      // Zero touchmove preventDefault() so vertical page scroll can NEVER lock or freeze
      if (!mobileScrollRef.current) return;

      const mobileTrigger = ScrollTrigger.create({
        trigger: mobileScrollRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.15,
        onUpdate: (self) => {
          const p = self.progress;
          if (mobileProgressRef.current) {
            gsap.set(mobileProgressRef.current, {
              scaleX: Math.max(0.22, p),
              force3D: true,
            });
          }
          const targetChapter = p < 0.34 ? 1 : p < 0.68 ? 2 : 3;
          if (targetChapter !== currentChapterRef.current) {
            goToChapter(targetChapter);
          }
        },
      });

      return () => {
        mobileTrigger.kill();
      };
    });

    return () => {
      mm.revert();
    };
  }, [goToChapter, handleScrollGesture]);

  // Helper to jump mobile scroll position + chapter smoothly when tapping tabs/Prev/Next/Swiping
  const handleMobileChapterSelect = useCallback((targetChapter: number) => {
    goToChapter(targetChapter);
    const track = mobileScrollRef.current;
    if (!track || window.innerWidth >= 1024) return;
    const rect = track.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const scrollable = Math.max(0, track.offsetHeight - window.innerHeight);
    if (scrollable > 0) {
      const progressStop = targetChapter === 1 ? 0.08 : targetChapter === 2 ? 0.5 : 0.92;
      window.scrollTo({
        top: trackTop + scrollable * progressStop,
        behavior: "smooth",
      });
    }
  }, [goToChapter]);

  // Mobile horizontal swipe handlers (never block vertical native scrolling!)
  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);

  const handleMobileTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleMobileTouchEnd = (e: React.TouchEvent) => {
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const diffX = touchStartXRef.current - endX;
    const diffY = touchStartYRef.current - endY;

    // Detect distinct horizontal swipe (at least 35px, and more horizontal than vertical)
    if (Math.abs(diffX) > 35 && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
      if (diffX > 0) {
        if (currentChapterRef.current < 3) {
          handleMobileChapterSelect(currentChapterRef.current + 1);
        }
      } else {
        if (currentChapterRef.current > 1) {
          handleMobileChapterSelect(currentChapterRef.current - 1);
        }
      }
    }
  };

  return (
    <section 
      ref={triggerRef} 
      id="compartment-heritage"
      className="relative w-full lg:h-[100dvh] bg-[#E9DFD1] text-[#2E211C] overflow-x-clip select-none border-t border-[#A07C52]/25 scroll-mt-0"
    >
      {/* ========================================================
          1. DESKTOP EDITORIAL STAGE (lg:flex)
          Features discrete 1-scroll chapter transitions with clip-path curtains
      ======================================================== */}
      <div 
        ref={containerRef}
        className="hidden lg:flex relative z-10 w-full max-w-[1440px] mx-auto h-full px-6 lg:px-10 xl:px-12 flex-col justify-between pt-20 xl:pt-24 pb-5 xl:pb-7"
      >
        {/* Section Header with Step Tracker and Direct Clickable Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-[#A07C52]/25 pb-3.5 xl:pb-4">
          <div className="flex items-center gap-3">
            <span className="font-sans text-sm text-[#2E211C] uppercase tracking-[0.04em] font-semibold">
              Our Story & Craft
            </span>
            <span className="inline-block w-8 h-[1px] bg-[#A07C52]/60" />
            <span className="text-sm text-[#2E211C] font-medium hidden xl:inline">
              Handcrafted with 35% pure perfume oil · Never watered down
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {[
              { id: 1, label: "01 Dominance" },
              { id: 2, label: "02 Crimson Belle" },
              { id: 3, label: "03 Zenith Force" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => goToChapter(tab.id)}
                className={`px-3.5 py-1.5 text-sm font-sans font-semibold rounded-lg transition-all duration-300 cursor-pointer ${
                  activeChapter === tab.id
                    ? "bg-[#2E211C] text-[#FBF8F3]"
                    : "text-[#2E211C] bg-[#FBF8F3]/75 hover:bg-[#FBF8F3] border border-[#A07C52]/25"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pinned Stage: 2-Column Editorial Split */}
        <div className="relative grid grid-cols-12 gap-8 lg:gap-10 xl:gap-14 2xl:gap-20 items-center flex-grow py-2 my-auto">
          
          {/* Left Column: Progress Line + Story Chapters (7 cols) */}
          <div className="col-span-7 relative flex items-center gap-8 xl:gap-10">
            {/* Elegant 3-Step Progress Track (Desktop) */}
            <div className="flex flex-col items-center shrink-0 pt-2">
              <div className="w-[2px] h-44 xl:h-48 2xl:h-56 bg-[#A07C52]/25 relative rounded-full overflow-hidden">
                <div 
                  ref={progressLineRef}
                  className="absolute top-0 left-0 w-full h-full bg-[#2E211C] origin-top transform-gpu"
                />
              </div>
              <div className="mt-3 text-sm font-sans font-semibold text-[#2E211C] text-center leading-tight">
                1 SCROLL<br />1 CHAPTER
              </div>
            </div>

            {/* Chapters Overlap Stage */}
            <div className="relative w-full min-h-[340px] xl:min-h-[380px] 2xl:min-h-[450px] flex items-center">
              {/* Chapter 01 */}
              <div ref={ch1WrapRef} className="absolute inset-0 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-sm font-sans tracking-[0.04em] text-[#2E211C] uppercase mb-2.5 xl:mb-3 font-semibold">
                  <Sparkles size={14} className="text-[#A07C52]" />
                  <span>Chapter 01 · Dominance</span>
                </div>
                <div className="overflow-hidden">
                  <h2 className="font-serif text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-tight leading-tight">
                    The Authority of
                  </h2>
                </div>
                <div className="overflow-hidden">
                  <h2 className="font-serif text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl font-bold tracking-tight leading-tight text-[#2E211C] italic">
                    Dominance Pour Homme
                  </h2>
                </div>
                <p className="mt-4 xl:mt-6 text-base lg:text-lg text-[#2E211C] font-medium leading-relaxed max-w-xl 2xl:max-w-2xl">
                  Commanding, sophisticated, and undeniably magnetic. Dominance combines aromatic warm spices and peppery accords with rich amber and noble woods — engineered for formal occasions and an unforgettable, authoritative presence.
                </p>
                <div className="mt-5 xl:mt-6 flex flex-wrap gap-2 text-sm font-sans font-medium uppercase tracking-[0.03em] text-[#2E211C]">
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Warm Spices</span>
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Peppery Accords</span>
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Golden Amber & Woods</span>
                </div>
              </div>

              {/* Chapter 02 */}
              <div ref={ch2WrapRef} className="absolute inset-0 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-sm font-sans tracking-[0.04em] text-[#2E211C] uppercase mb-2.5 xl:mb-3 font-semibold">
                  <Sparkles size={14} className="text-[#A07C52]" />
                  <span>Chapter 02 · Crimson Belle</span>
                </div>
                <div className="overflow-hidden">
                  <h2 className="font-serif text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-tight leading-tight">
                    The Radiance of
                  </h2>
                </div>
                <div className="overflow-hidden">
                  <h2 className="font-serif text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl font-bold tracking-tight leading-tight text-[#2E211C] italic">
                    Crimson Belle Pour Femme
                  </h2>
                </div>
                <p className="mt-4 xl:mt-6 text-base lg:text-lg text-[#2E211C] font-medium leading-relaxed max-w-xl 2xl:max-w-2xl">
                  Enchanting, radiant, and effortlessly captivating. Crimson Belle weaves sweet floral accords and bright citrus with white blossoms, velvety honey, and warm amber woods at a long-lasting 35% pure perfume concentration.
                </p>
                <div className="mt-5 xl:mt-6 flex flex-wrap gap-2 text-sm font-sans font-medium uppercase tracking-[0.03em] text-[#2E211C]">
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Sweet Florals</span>
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">White Blossoms & Honey</span>
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">35% Pure Perfume Oil</span>
                </div>
              </div>

              {/* Chapter 03 */}
              <div ref={ch3WrapRef} className="absolute inset-0 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-sm font-sans tracking-[0.04em] text-[#2E211C] uppercase mb-2.5 xl:mb-3 font-semibold">
                  <Shield size={14} className="text-[#A07C52]" />
                  <span>Chapter 03 · Zenith Force</span>
                </div>
                <div className="overflow-hidden">
                  <h2 className="font-serif text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl font-bold text-[#2E211C] tracking-tight leading-tight">
                    The Power of
                  </h2>
                </div>
                <div className="overflow-hidden">
                  <h2 className="font-serif text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl font-bold tracking-tight leading-tight text-[#2E211C] italic">
                    Zenith Force Pour Homme
                  </h2>
                </div>
                <p className="mt-4 xl:mt-6 text-base lg:text-lg text-[#2E211C] font-medium leading-relaxed max-w-xl 2xl:max-w-2xl">
                  Crisp, exhilarating, and regal. Zenith Force captures invigorating Mediterranean citrus, fresh marine sea breeze, and cool aromatics over an enduring base of clean cedarwood and warm amber — bottled in heavy optical crystal.
                </p>
                <div className="mt-5 xl:mt-6 flex flex-wrap gap-2 text-sm font-sans font-medium uppercase tracking-[0.03em] text-[#2E211C]">
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Crisp Citrus</span>
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Marine Sea Breeze</span>
                  <span className="bg-[#FBF8F3] border border-[#A07C52]/35 px-3 py-1.5 rounded-lg">Clean Woods & Amber</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Visual Stage with Clip-Path Curtain Reveals (5 cols) */}
          <div className="col-span-5 relative w-full aspect-[4/5] max-h-[360px] lg:max-h-[380px] xl:max-h-[430px] 2xl:max-h-[550px] mx-auto rounded-3xl overflow-hidden border border-[#A07C52]/35 shadow-lg bg-[#FBF8F3]">
            {/* Visual 1 */}
            <div 
              ref={imgFrame1Ref}
              className="absolute inset-0 w-full h-full transform-gpu will-change-[clip-path,transform]"
            >
              <picture className="w-full h-full">
                <img 
                  ref={img1Ref}
                  src="/images/dominance_elite_b08bed1c.webp" 
                  alt="Dominance Pour Homme - Amour Essence" 
                  className="w-full h-full object-cover object-[center_42%] transform-gpu will-change-transform"
                  loading="eager"
                  decoding="async"
                />
              </picture>
              <div className="absolute bottom-4 left-4 right-4 bg-[#FBF8F3]/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#A07C52]/35 text-sm font-sans font-medium text-[#2E211C] shadow-sm">
                <span className="text-[#2E211C] font-semibold font-sans">Dominance · Pour Homme:</span> Spicy Amber & Noble Woods
              </div>
            </div>

            {/* Visual 2 */}
            <div 
              ref={imgFrame2Ref}
              className="absolute inset-0 w-full h-full transform-gpu will-change-[clip-path,transform]"
            >
              <picture className="w-full h-full">
                <img 
                  ref={img2Ref}
                  src="/images/crimson_belle_elite_cbb39ef1.webp" 
                  alt="Crimson Belle Pour Femme - Amour Essence" 
                  className="w-full h-full object-cover object-[center_52%] transform-gpu will-change-transform"
                  loading="eager"
                  decoding="async"
                />
              </picture>
              <div className="absolute bottom-4 left-4 right-4 bg-[#FBF8F3]/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#A07C52]/35 text-sm font-sans font-medium text-[#2E211C] shadow-sm">
                <span className="text-[#2E211C] font-semibold font-sans">Crimson Belle · Pour Femme:</span> 35% Pure Oil & Sweet Florals
              </div>
            </div>

            {/* Visual 3 */}
            <div 
              ref={imgFrame3Ref}
              className="absolute inset-0 w-full h-full transform-gpu will-change-[clip-path,transform]"
            >
              <picture className="w-full h-full">
                <img 
                  ref={img3Ref}
                  src="/images/zeinth_edit_d40ccff3.webp" 
                  alt="Zenith Force Pour Homme - Amour Essence" 
                  className="w-full h-full object-cover object-[center_56%] transform-gpu will-change-transform"
                  loading="eager"
                  decoding="async"
                />
              </picture>
              <div className="absolute bottom-4 left-4 right-4 bg-[#FBF8F3]/95 backdrop-blur-md px-4 py-2.5 rounded-xl border border-[#A07C52]/35 text-sm font-sans font-medium text-[#2E211C] shadow-sm">
                <span className="text-[#2E211C] font-semibold font-sans">Zenith Force · Pour Homme:</span> Aquatic Citrus & Fresh Marine Accords
              </div>
            </div>
          </div>
        </div>

        {/* Section Footer Bar with Indicator Dots */}
        <div className="flex items-center justify-between text-sm font-sans font-medium text-[#2E211C] pt-3 border-t border-[#A07C52]/25">
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((num) => (
              <button
                key={num}
                onClick={() => goToChapter(num)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  activeChapter === num 
                    ? "w-6 h-2 bg-[#2E211C]" 
                    : "w-2 h-2 bg-[#A07C52]/40 hover:bg-[#2E211C]/60"
                }`}
                aria-label={`Jump to Chapter ${num}`}
              />
            ))}
            <span className="ml-2 text-[#2E211C] tracking-[0.03em]">1 SCROLL ADVANCES CHAPTER</span>
          </div>

          <span className="text-[#2E211C] font-semibold tracking-[0.04em]">PURE LUXURY PERFUMES</span>
        </div>
      </div>

      {/* ========================================================
          2. MOBILE RESPONSIVE SCROLL-DRIVEN STICKY STORYTELLING (lg:hidden)
      ======================================================== */}
      <div
        ref={mobileScrollRef}
        className="lg:hidden relative z-10 w-full h-[185svh] sm:h-[200svh]"
      >
        <div
          onTouchStart={handleMobileTouchStart}
          onTouchEnd={handleMobileTouchEnd}
          className="sticky top-0 h-[100svh] w-full max-w-lg md:max-w-2xl mx-auto px-4 sm:px-6 pt-16 sm:pt-20 pb-10 sm:pb-14 flex flex-col justify-between overflow-hidden"
        >
          {/* Mobile Section Header */}
          <div className="text-center pb-2 border-b border-[#A07C52]/25 shrink-0">
            <div className="inline-flex items-center gap-1.5 text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.04em] mb-0.5">
              <Sparkles size={13} className="text-[#A07C52]" />
              <span>Our Story & Craft</span>
            </div>
            <h2 className="font-serif text-xl min-[390px]:text-2xl sm:text-3xl font-bold text-[#2E211C] leading-tight">
              Pure Luxury · <span className="italic font-bold text-[#2E211C]">Never Watered Down</span>
            </h2>

            {/* Interactive Chapter Switcher Tabs */}
            <div className="flex items-center justify-center gap-1 p-1 bg-[#FBF8F3] rounded-xl border border-[#A07C52]/30 mt-2 shadow-sm">
              {[
                { id: 1, label: "01 Dominance", shortLabel: "01 Dominance" },
                { id: 2, label: "02 Crimson Belle", shortLabel: "02 Crimson" },
                { id: 3, label: "03 Zenith Force", shortLabel: "03 Zenith" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleMobileChapterSelect(tab.id)}
                  className={`flex-1 py-1.5 sm:py-2 text-sm font-sans font-semibold rounded-lg transition-all duration-300 cursor-pointer whitespace-nowrap px-1.5 ${
                    mobileChapter === tab.id
                      ? "bg-[#2E211C] text-[#FBF8F3] shadow-sm"
                      : "text-[#2E211C]"
                  }`}
                >
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Step Progress Line */}
            <div className="w-full h-1.5 bg-[#A07C52]/25 rounded-full mt-2 overflow-hidden">
              <div 
                ref={mobileProgressRef} 
                className="h-full bg-[#2E211C] w-full origin-left transform-gpu" 
              />
            </div>
          </div>

          {/* LAYERED CARD STAGE */}
          <div className="relative w-full my-1.5 sm:my-2 flex-1 min-h-[260px] max-h-[55svh] sm:max-h-[490px]">
            {/* Card 1: Dominance */}
            <div 
              ref={mobileCard1Ref}
              className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/35 p-3 sm:p-5 shadow-lg overflow-hidden will-change-transform z-10"
            >
              <div>
                <div className="relative aspect-[16/9] max-h-[min(135px,18svh)] sm:max-h-[210px] w-full rounded-xl overflow-hidden bg-[#E9DFD1]/40 mb-2 border border-[#A07C52]/25 shadow-sm shrink-0">
                  <img 
                    src="/images/dominance_elite_b08bed1c.webp" 
                    alt="Dominance Pour Homme - Amour Essence" 
                    className="w-full h-full object-cover object-[center_42%]" 
                    loading="eager" 
                    decoding="async"
                  />
                  <div className="absolute top-2 left-2 bg-[#2E211C]/90 border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-sans font-semibold px-2.5 py-0.5 sm:py-1 rounded-md">
                    Dominance · Pour Homme
                  </div>
                </div>
                <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] block mb-0.5">Chapter 01 · Signature</span>
                <h3 className="font-sans text-lg sm:text-xl font-bold text-[#2E211C] leading-snug">Dominance · Pour Homme</h3>
                <p className="mt-1 text-base text-[#2E211C] font-medium leading-snug line-clamp-2 sm:line-clamp-3">
                  Rich spicy accords meet warm amber and noble woods in a bold, commanding fragrance crafted for an authoritative evening presence.
                </p>
              </div>
              <div className="pt-2 border-t border-[#A07C52]/20 flex flex-wrap gap-1.5 text-sm font-sans font-medium text-[#2E211C]">
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Warm Spices</span>
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Peppery Notes</span>
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Amber & Woods</span>
              </div>
            </div>

            {/* Card 2: Crimson Belle */}
            <div 
              ref={mobileCard2Ref}
              className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/35 p-3 sm:p-5 shadow-lg overflow-hidden will-change-transform z-20 pointer-events-none"
            >
              <div>
                <div className="relative aspect-[16/9] max-h-[min(135px,18svh)] sm:max-h-[210px] w-full rounded-xl overflow-hidden bg-[#E9DFD1]/40 mb-2 border border-[#A07C52]/25 shadow-sm shrink-0">
                  <img 
                    src="/images/crimson_belle_elite_cbb39ef1.webp" 
                    alt="Crimson Belle Pour Femme - Amour Essence" 
                    className="w-full h-full object-cover object-[center_52%]" 
                    loading="eager" 
                    decoding="async"
                  />
                  <div className="absolute top-2 left-2 bg-[#2E211C]/90 border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-sans font-semibold px-2.5 py-0.5 sm:py-1 rounded-md">
                    Crimson Belle · Pour Femme
                  </div>
                </div>
                <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] block mb-0.5">Chapter 02 · Pour Femme</span>
                <h3 className="font-sans text-lg sm:text-xl font-bold text-[#2E211C] leading-snug">Crimson Belle · Pour Femme</h3>
                <p className="mt-1 text-base text-[#2E211C] font-medium leading-snug line-clamp-2 sm:line-clamp-3">
                  Sweet florals, bright citrus, and honeyed white blossoms woven with warm amber and patchouli at 35% pure perfume concentration.
                </p>
              </div>
              <div className="pt-2 border-t border-[#A07C52]/20 flex flex-wrap gap-1.5 text-sm font-sans font-medium text-[#2E211C]">
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Sweet Florals</span>
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">White Blossoms</span>
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">35% Pure Oil</span>
              </div>
            </div>

            {/* Card 3: Zenith Force */}
            <div 
              ref={mobileCard3Ref}
              className="absolute inset-0 flex flex-col justify-between rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/35 p-3 sm:p-5 shadow-lg overflow-hidden will-change-transform z-30 pointer-events-none"
            >
              <div>
                <div className="relative aspect-[16/9] max-h-[min(135px,18svh)] sm:max-h-[210px] w-full rounded-xl overflow-hidden bg-[#E9DFD1]/40 mb-2 border border-[#A07C52]/25 shadow-sm shrink-0">
                  <img 
                    src="/images/zeinth_edit_d40ccff3.webp" 
                    alt="Zenith Force Pour Homme - Amour Essence" 
                    className="w-full h-full object-cover object-[center_56%]" 
                    loading="eager" 
                    decoding="async"
                  />
                  <div className="absolute top-2 left-2 bg-[#2E211C]/90 border border-[#A07C52]/40 text-[#FBF8F3] text-sm font-sans font-semibold px-2.5 py-0.5 sm:py-1 rounded-md">
                    Zenith Force · Pour Homme
                  </div>
                </div>
                <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] block mb-0.5">Chapter 03 · Aquatic Fresh</span>
                <h3 className="font-sans text-lg sm:text-xl font-bold text-[#2E211C] leading-snug">Zenith Force · Pour Homme</h3>
                <p className="mt-1 text-base text-[#2E211C] font-medium leading-snug line-clamp-2 sm:line-clamp-3">
                  Invigorating Mediterranean citrus and fresh marine sea breeze balanced by crisp aromatics and refined cedarwood.
                </p>
              </div>
              <div className="pt-2 border-t border-[#A07C52]/20 flex flex-wrap gap-1.5 text-sm font-sans font-medium text-[#2E211C]">
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Crisp Citrus</span>
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Marine Accords</span>
                <span className="bg-[#E9DFD1] px-2.5 py-0.5 sm:py-1 rounded">Clean Woods</span>
              </div>
            </div>
          </div>

          {/* Mobile Navigation Controls & Stepper Dots */}
          <div className="flex items-center justify-between pt-2 border-t border-[#A07C52]/25 text-sm font-sans font-semibold shrink-0">
            <button
              onClick={() => {
                if (mobileChapter > 1) handleMobileChapterSelect(mobileChapter - 1);
              }}
              disabled={mobileChapter === 1}
              className={`flex items-center gap-1 px-3.5 py-2 rounded-lg border transition-all cursor-pointer ${
                mobileChapter === 1 
                  ? "border-[#A07C52]/25 bg-[#E9DFD1]/60 text-[#2E211C] opacity-45 cursor-not-allowed" 
                  : "border-[#A07C52]/50 text-[#2E211C] bg-[#FBF8F3] hover:bg-[#2E211C] hover:text-[#FBF8F3]"
              }`}
            >
              <ChevronLeft size={15} />
              <span>Prev</span>
            </button>

            <div className="flex items-center gap-2">
              {[1, 2, 3].map((num) => (
                <button
                  key={num}
                  onClick={() => handleMobileChapterSelect(num)}
                  className={`h-2.5 rounded-full cursor-pointer transition-all ${
                    mobileChapter === num ? "bg-[#2E211C] w-6" : "bg-[#A07C52]/40 w-2.5"
                  }`}
                  aria-label={`Jump to Chapter ${num}`}
                />
              ))}
            </div>

            <button
              onClick={() => {
                if (mobileChapter < 3) handleMobileChapterSelect(mobileChapter + 1);
              }}
              disabled={mobileChapter === 3}
              className={`flex items-center gap-1 px-3.5 py-2 rounded-lg border transition-all cursor-pointer ${
                mobileChapter === 3 
                  ? "border-[#A07C52]/25 bg-[#E9DFD1]/60 text-[#2E211C] opacity-45 cursor-not-allowed" 
                  : "border-[#A07C52]/50 text-[#2E211C] bg-[#FBF8F3] hover:bg-[#2E211C] hover:text-[#FBF8F3]"
              }`}
            >
              <span>Next</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
