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
  
  // 1. HERO SCROLL ANIMATIONS (500vh ensures smooth, synced phases)
  // Usable sticky scroll space is progress 0.0 to 0.8. We map everything safely inside this range.
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // --- PHASE 1: [0.0 to 0.02] Title & Bottle High ---
  // --- PHASE 2: [0.03 to 0.35] Bottle moves down, Store text L/R ---
  // --- PHASE 3: [0.45 to 0.70] Bottle moves down more, Alpha text below ---
  
  // TITLE (Fades out almost instantly on first scroll)
  const titleOpacity = useTransform(heroProgress, [0, 0.02], [1, 0]);
  const titleY = useTransform(heroProgress, [0, 0.02], ["0px", "-50px"]);

  // BOTTLE (Starts high, moves down to middle, moves down lower)
  const bottleY = useTransform(heroProgress, 
    [0, 0.02, 0.08, 0.4, 0.45], 
    ["-12vh", "-12vh", "-5vh", "-5vh", "0vh"]
  );
  const bottleScale = useTransform(heroProgress, 
    [0, 0.02, 0.08, 0.4, 0.45], 
    [1.05, 1.05, 0.9, 0.9, 0.8] 
  );
  // Fades out safely before the container scrolls away at 0.8
  const bottleOpacity = useTransform(heroProgress, [0.7, 0.75], [1, 0]);

  // STORE DESCRIPTION (Phase 2)
  // APPEARS FASTER: Fades in extremely early (0.02->0.08)
  // STAYS LONGER: Stays fully visible for a massive window (0.08->0.35)
  const storeOpacity = useTransform(heroProgress, [0.02, 0.08, 0.35, 0.4], [0, 1, 1, 0]);
  const storeLeftX = useTransform(heroProgress, [0.02, 0.08], ["-100px", "0px"]);
  const storeRightX = useTransform(heroProgress, [0.02, 0.08], ["100px", "0px"]);

  // ALPHA RUSH DETAILS (Phase 3)
  // Fades in after store desc (0.4->0.45)
  // Stays fully visible for a massive window (0.45->0.7)
  const alphaOpacity = useTransform(heroProgress, [0.4, 0.45, 0.7, 0.75], [0, 1, 1, 0]);
  const alphaY = useTransform(heroProgress, [0.4, 0.45], ["30px", "0px"]);

  // 2. CAROUSEL SCROLL ANIMATIONS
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
      
      {/* 1. IMMERSIVE HERO WRAPPER (500vh) */}
      <section ref={heroRef} className="relative h-[500vh] z-10">
        
        {/* STICKY CONTAINER */}
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center justify-center">
          
          {/* BACKGROUND GLOW */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ willChange: "transform" }}>
            <div className="w-[80vw] h-[80vw] md:w-[40vw] md:h-[40vw] bg-[#BFA373]/10 blur-[120px] rounded-full transform-gpu" />
          </div>

          {/* MAIN BOTTLE */}
          <motion.div 
            style={{ scale: bottleScale, y: bottleY, opacity: bottleOpacity, willChange: "transform, opacity" }}
            className="absolute z-20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex justify-center pointer-events-none"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} 
              className="w-[85vw] max-w-[350px] md:max-w-[400px] relative pointer-events-auto transform-gpu"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
                <img 
                  src="/alpha-rush-cinematic.jfif" 
                  alt="Alpha Rush Fragrance" 
                  className="w-full h-full object-cover relative z-10"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-black/20 to-transparent z-20" />
              </div>
            </motion.div>
          </motion.div>

          {/* PHASE 1: TITLE */}
          <motion.div 
            style={{ opacity: titleOpacity, y: titleY, willChange: "transform, opacity" }} 
            className="absolute z-30 top-[12vh] md:top-[15vh] w-full flex justify-center pointer-events-none"
          >
            <div className="text-center">
              <h1 className="font-serif text-5xl md:text-7xl tracking-[0.1em] font-light text-[#BFA373] drop-shadow-lg">
                AMOUR
              </h1>
              <h1 className="font-serif text-5xl md:text-7xl tracking-[0.1em] font-light text-white mt-1 drop-shadow-lg">
                ESSENCE
              </h1>
              <p className="tracking-[0.4em] uppercase text-[9px] md:text-xs mt-6 text-[#BFA373]/70">
                Scroll to Experience
              </p>
              <div className="w-[1px] h-10 bg-gradient-to-b from-[#BFA373]/50 to-transparent mx-auto mt-4" />
            </div>
          </motion.div>

          {/* PHASE 2: STORE DESCRIPTION */}
          {/* Changed to bottom-[10vh] so it never falls off the screen on short monitors */}
          <motion.div 
            style={{ opacity: storeOpacity, willChange: "opacity" }}
            className="absolute z-40 bottom-[10vh] md:bottom-[15vh] w-full flex justify-center pointer-events-none px-4"
          >
            <div className="w-[90%] md:w-[600px] text-center">
              <h2 className="font-serif text-2xl md:text-4xl text-white mb-3 font-light drop-shadow-md flex justify-center flex-wrap gap-x-2 md:gap-x-3">
                <motion.span style={{ x: storeLeftX, willChange: "transform" }} className="inline-block">THE PINNACLE</motion.span>
                <motion.span style={{ x: storeRightX, willChange: "transform" }} className="text-[#BFA373] italic inline-block">OF LUXURY</motion.span>
              </h2>
              <p className="text-white/80 font-light tracking-wide text-xs md:text-sm leading-relaxed max-w-[450px] mx-auto drop-shadow-md mt-2">
                We curate the world's most exquisite and rare artisanal fragrances, designed to leave an unforgettable trail and an undeniable statement.
              </p>
            </div>
          </motion.div>

          {/* PHASE 3: ALPHA RUSH DETAILS */}
          {/* Changed to bottom-[10vh] so it never falls off the screen on short monitors */}
          <motion.div 
            style={{ opacity: alphaOpacity, y: alphaY, willChange: "transform, opacity" }}
            className="absolute z-40 bottom-[10vh] md:bottom-[15vh] w-full flex justify-center pointer-events-none px-4"
          >
            <div className="w-[90%] md:w-[650px] text-center">
              <h2 className="font-serif text-3xl md:text-5xl text-[#BFA373] mb-3 font-light drop-shadow-md tracking-widest uppercase">
                Alpha Rush
              </h2>
              <p className="text-white/90 font-light tracking-wide text-sm md:text-base leading-relaxed max-w-[550px] mx-auto drop-shadow-lg mt-2">
                Command the room. Become the undeniable center of attraction. A boldly unapologetic fragrance engineered with profound strength.
              </p>
              <div className="flex flex-wrap justify-center gap-3 mt-6 text-[9px] uppercase tracking-[0.2em] font-mono text-white/70">
                <span className="border border-[#BFA373]/30 bg-black/60 px-4 py-2 rounded-sm backdrop-blur-md">Magnetic</span>
                <span className="border border-[#BFA373]/30 bg-black/60 px-4 py-2 rounded-sm backdrop-blur-md">Bold</span>
                <span className="border border-[#BFA373]/30 bg-black/60 px-4 py-2 rounded-sm backdrop-blur-md">Dominant</span>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* 2. THE COLLECTIONS GALLERY */}
      <section ref={carouselRef} className="relative h-[200vh] bg-[#030303] z-10 border-t border-white/5">
        <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden py-10">
          
          <div className="text-center mb-10 md:mb-16 relative z-20">
            <h2 className="font-serif text-2xl md:text-3xl tracking-[0.2em] uppercase text-white font-light">Discover Bestsellers</h2>
            <div className="w-8 h-[1px] bg-[#BFA373]/50 mx-auto mt-6" />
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
                    <div className="h-[220px] md:h-[320px] w-full bg-[#0A0A0A] border border-white/5 group-hover:border-[#BFA373]/30 flex items-center justify-center transition-all duration-500 relative overflow-hidden p-2">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 transform-gpu" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="font-serif text-6xl text-white/5 group-hover:text-[#BFA373]/10 transition-colors">A</span>
                      )}
                    </div>
                    <div className="mt-4 text-center">
                      <p className="text-[9px] text-[#BFA373] tracking-[0.2em] uppercase mb-1">Perfume</p>
                      <h4 className="font-serif text-sm md:text-base text-white group-hover:text-[#BFA373] transition-colors truncate px-2">{p.name}</h4>
                    </div>
                  </Link>
                )) : (
                  <div className="text-white/40 text-xs font-mono uppercase pl-10">Loading Men's Collection...</div>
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
                    <div className="h-[220px] md:h-[320px] w-full bg-[#0A0A0A] border border-white/5 group-hover:border-[#BFA373]/30 flex items-center justify-center transition-all duration-500 relative overflow-hidden p-2">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-700 transform-gpu" referrerPolicy="no-referrer" />
                      ) : (
                        <span className="font-serif text-6xl text-white/5 group-hover:text-[#BFA373]/10 transition-colors">V</span>
                      )}
                    </div>
                    <div className="mt-4 text-center">
                      <p className="text-[9px] text-[#BFA373] tracking-[0.2em] uppercase mb-1">Perfume</p>
                      <h4 className="font-serif text-sm md:text-base text-white group-hover:text-[#BFA373] transition-colors truncate px-2">{p.name}</h4>
                    </div>
                  </Link>
                )) : (
                  <div className="text-white/40 text-xs font-mono uppercase pl-10">Loading Women's Collection...</div>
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
