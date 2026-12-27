const fs = require('fs');

const content = `"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { getProducts, Product } from "@/lib/supabase/products";

export default function HomePage() {
  const [mensProducts, setMensProducts] = useState<Product[]>([]);
  const [womensProducts, setWomensProducts] = useState<Product[]>([]);
  
  const heroRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLElement>(null);
  
  // ==========================================
  // 1. PERFECTLY TIMED HERO SCROLL
  // We use 400vh to give a massive amount of scrolling room.
  // CRITICAL FIX: "end end" means the progress goes from 0.0 to 1.0 EXACTLY 
  // during the time the sticky element is locked to the screen. 
  // No animations will be lost off-screen!
  // ==========================================
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end end"],
  });

  // BOTTLE IMAGE
  const bottleY = useTransform(heroProgress, [0, 0.25], ["0vh", "-8vh"]);
  const bottleScale = useTransform(heroProgress, [0, 0.25], [1.1, 0.9]);
  
  // SECTION 1: TITLE
  // Shows at the very top, fades out quickly as you scroll (0 to 0.2)
  const titleOpacity = useTransform(heroProgress, [0, 0.2], [1, 0]);
  const titleY = useTransform(heroProgress, [0, 0.2], ["0px", "-40px"]);

  // SECTION 2: STORE DESCRIPTION
  // Fades in right after title leaves (0.2 to 0.3)
  // Stays locked in for a huge duration (0.3 to 0.6)
  // Fades out (0.6 to 0.7)
  const storeOpacity = useTransform(heroProgress, [0.2, 0.3, 0.6, 0.7], [0, 1, 1, 0]);
  const storeLeftX = useTransform(heroProgress, [0.2, 0.3], ["-100px", "0px"]);
  const storeRightX = useTransform(heroProgress, [0.2, 0.3], ["100px", "0px"]);

  // SECTION 3: ALPHA RUSH DETAILS
  // Fades in right after store leaves (0.7 to 0.8)
  // Stays fully visible forever (0.8 to 1.0+) because it will naturally scroll up with the page
  const alphaOpacity = useTransform(heroProgress, [0.7, 0.8, 1.0], [0, 1, 1]);
  const alphaY = useTransform(heroProgress, [0.7, 0.8], ["30px", "0px"]);

  // ==========================================
  // 2. CAROUSEL SCROLL ANIMATIONS
  // ==========================================
  const { scrollYProgress: carouselProgress } = useScroll({
    target: carouselRef,
    offset: ["start end", "end start"],
  });

  const menX = useTransform(carouselProgress, [0, 1], ["5%", "-35%"]);
  const womenX = useTransform(carouselProgress, [0, 1], ["-35%", "5%"]);

  useEffect(() => {
    async function loadData() {
      const men = await getProducts({ gender: "men" });
      const women = await getProducts({ gender: "women" });
      setMensProducts(men);
      setWomensProducts(women);
    }
    loadData();
  }, []);

  return (
    <div className="bg-[#030303] w-full min-h-screen text-[#F5F5F5] overflow-x-clip relative selection:bg-[#BFA373] selection:text-black">
      
      {/* 1. HERO WRAPPER (400vh for ultra smooth, long scroll) */}
      <section ref={heroRef} className="relative h-[400vh] z-10">
        
        {/* STICKY CONTAINER (Locks to screen while scrolling) */}
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#030303]">
          
          {/* BACKGROUND GLOW */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ willChange: "transform" }}>
            <div className="w-[80vw] h-[80vw] md:w-[40vw] md:h-[40vw] bg-[#BFA373]/10 blur-[120px] rounded-full transform-gpu" />
          </div>

          {/* MAIN BOTTLE IMAGE */}
          <motion.div 
            style={{ scale: bottleScale, y: bottleY, willChange: "transform" }}
            className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} 
              className="w-[85vw] max-w-[350px] md:max-w-[420px] relative pointer-events-auto transform-gpu"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm shadow-[0_10px_50px_rgba(0,0,0,0.8)]">
                <img 
                  src="/alpha-rush-cinematic.jfif" 
                  alt="Alpha Rush Fragrance" 
                  className="w-full h-full object-cover relative z-10"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-black/30 to-transparent z-20" />
              </div>
            </motion.div>
          </motion.div>

          {/* SECTION 1: TITLE (Centered perfectly over the bottle) */}
          <motion.div 
            style={{ opacity: titleOpacity, y: titleY, willChange: "transform, opacity" }} 
            className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-none pb-[5vh]"
          >
            <h1 className="font-serif text-5xl md:text-8xl tracking-[0.1em] font-light text-[#BFA373] drop-shadow-2xl">
              AMOUR
            </h1>
            <h1 className="font-serif text-5xl md:text-8xl tracking-[0.1em] font-light text-white mt-2 drop-shadow-2xl">
              ESSENCE
            </h1>
            <p className="tracking-[0.4em] uppercase text-[9px] md:text-xs mt-6 text-[#BFA373] drop-shadow-md bg-black/30 px-6 py-2 rounded-full backdrop-blur-sm border border-[#BFA373]/20">
              Scroll to Experience
            </p>
          </motion.div>

          {/* SECTION 2: STORE DESCRIPTION (Anchored to the absolute bottom) */}
          <motion.div 
            style={{ opacity: storeOpacity, willChange: "opacity" }}
            className="absolute inset-0 z-40 flex flex-col items-center justify-end pb-[10vh] md:pb-[15vh] pointer-events-none px-4"
          >
            <div className="w-full max-w-[650px] text-center bg-gradient-to-t from-[#030303] via-[#030303]/80 to-transparent pt-12 pb-4">
              <h2 className="font-serif text-2xl md:text-4xl text-white mb-3 font-light drop-shadow-lg tracking-widest uppercase flex justify-center gap-2 overflow-hidden">
                <motion.span style={{ x: storeLeftX, willChange: "transform" }} className="inline-block">THE PINNACLE</motion.span>
                <motion.span style={{ x: storeRightX, willChange: "transform" }} className="text-[#BFA373] italic inline-block">OF LUXURY</motion.span>
              </h2>
              <p className="text-white/80 font-light tracking-wide text-sm md:text-base leading-relaxed drop-shadow-md">
                We curate the world's most exquisite and rare artisanal fragrances, designed to leave an unforgettable trail and an undeniable statement wherever you go.
              </p>
            </div>
          </motion.div>

          {/* SECTION 3: ALPHA RUSH DETAILS (Anchored to the absolute bottom) */}
          <motion.div 
            style={{ opacity: alphaOpacity, y: alphaY, willChange: "transform, opacity" }}
            className="absolute inset-0 z-40 flex flex-col items-center justify-end pb-[10vh] md:pb-[15vh] pointer-events-none px-4"
          >
            <div className="w-full max-w-[650px] text-center bg-gradient-to-t from-[#030303] via-[#030303]/80 to-transparent pt-12 pb-4">
              <h2 className="font-serif text-3xl md:text-5xl text-[#BFA373] mb-4 font-light drop-shadow-lg tracking-widest uppercase">
                Alpha Rush
              </h2>
              <p className="text-white/90 font-light tracking-wide text-sm md:text-base leading-relaxed drop-shadow-lg">
                Command the room. Become the undeniable center of attraction. A boldly unapologetic fragrance engineered with profound strength.
              </p>
              <div className="flex flex-wrap justify-center gap-3 mt-6 text-[9px] md:text-xs uppercase tracking-[0.2em] font-mono text-white/80">
                <span className="border border-[#BFA373]/40 bg-black/80 px-4 py-2 rounded-sm backdrop-blur-md">Magnetic</span>
                <span className="border border-[#BFA373]/40 bg-black/80 px-4 py-2 rounded-sm backdrop-blur-md">Bold</span>
                <span className="border border-[#BFA373]/40 bg-black/80 px-4 py-2 rounded-sm backdrop-blur-md">Dominant</span>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* 2. THE COLLECTIONS GALLERY */}
      <section ref={carouselRef} className="relative h-[200vh] bg-[#030303] z-10 border-t border-[#BFA373]/20">
        <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden py-10">
          
          <div className="text-center mb-10 md:mb-16 relative z-20">
            <h2 className="font-serif text-2xl md:text-3xl tracking-[0.2em] uppercase text-[#BFA373] font-light">Discover Bestsellers</h2>
            <div className="w-12 h-[1px] bg-[#BFA373]/50 mx-auto mt-6" />
          </div>

          <div className="flex flex-col gap-10 md:gap-16">
            {/* Men's Row */}
            <div className="relative w-full">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <h3 className="font-serif text-5xl text-white/5 -rotate-90">HOMME</h3>
              </div>
              <motion.div style={{ x: menX, willChange: "transform" }} className="flex gap-4 md:gap-6 w-max pl-[5vw] md:pl-[10vw]">
                {mensProducts.length > 0 ? mensProducts.map((p) => (
                  <Link href={\`/shop/\${p.slug}\`} key={\`m-\${p.id}\`} className="block w-[180px] md:w-[260px] group">
                    {/* COMPLETE IMAGES: Fixed height, object-contain, padding */}
                    <div className="h-[250px] md:h-[320px] w-full bg-[#0A0A0A] border border-white/5 group-hover:border-[#BFA373]/40 flex items-center justify-center transition-all duration-500 relative overflow-hidden p-6">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 transform-gpu" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="font-serif text-6xl text-white/5 group-hover:text-[#BFA373]/10 transition-colors">A</span>
                      )}
                    </div>
                    <div className="mt-5 text-center">
                      <p className="text-[9px] text-[#BFA373] tracking-[0.2em] uppercase mb-1 font-mono">Eau De Parfum</p>
                      <h4 className="font-serif text-sm md:text-base text-white group-hover:text-[#BFA373] transition-colors truncate px-2">{p.name}</h4>
                    </div>
                  </Link>
                )) : (
                  <div className="text-[#BFA373]/50 text-xs font-mono uppercase pl-10">Loading Men's Collection...</div>
                )}
              </motion.div>
            </div>

            {/* Women's Row */}
            <div className="relative w-full">
              <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <h3 className="font-serif text-5xl text-white/5 rotate-90">FEMME</h3>
              </div>
              <motion.div style={{ x: womenX, willChange: "transform" }} className="flex gap-4 md:gap-6 w-max pl-[5vw]">
                {womensProducts.length > 0 ? womensProducts.map((p) => (
                  <Link href={\`/shop/\${p.slug}\`} key={\`w-\${p.id}\`} className="block w-[180px] md:w-[260px] group">
                    <div className="h-[250px] md:h-[320px] w-full bg-[#0A0A0A] border border-white/5 group-hover:border-[#BFA373]/40 flex items-center justify-center transition-all duration-500 relative overflow-hidden p-6">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 transform-gpu" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="font-serif text-6xl text-white/5 group-hover:text-[#BFA373]/10 transition-colors">V</span>
                      )}
                    </div>
                    <div className="mt-5 text-center">
                      <p className="text-[9px] text-[#BFA373] tracking-[0.2em] uppercase mb-1 font-mono">Eau De Parfum</p>
                      <h4 className="font-serif text-sm md:text-base text-white group-hover:text-[#BFA373] transition-colors truncate px-2">{p.name}</h4>
                    </div>
                  </Link>
                )) : (
                  <div className="text-[#BFA373]/50 text-xs font-mono uppercase pl-10">Loading Women's Collection...</div>
                )}
              </motion.div>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}
`;
fs.writeFileSync('app/page.tsx', content);
