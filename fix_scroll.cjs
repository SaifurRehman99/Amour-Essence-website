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
  
  // Hero Scroll Animations - Spanning 600vh for ultra-smooth, long-duration distribution
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // 1. BOTTLE ANIMATIONS 
  // Wait for title to scroll away (0 to 0.15), then moves up LESS than before (-15vh instead of -25vh)
  const bottleY = useTransform(heroProgress, [0, 0.15, 0.25], ["0vh", "0vh", "-15vh"]);
  const bottleScale = useTransform(heroProgress, [0, 0.15, 0.25], [1, 1, 0.9]);
  const bottleOpacity = useTransform(heroProgress, [0.85, 0.95], [1, 0]);

  // 2. STORE DESCRIPTION 
  // Fades in slowly (0.15->0.25), STAYS VISIBLE FOR A LONG TIME (0.25->0.45), Fades out (0.45->0.5)
  const storeOpacity = useTransform(heroProgress, [0.15, 0.25, 0.45, 0.5], [0, 1, 1, 0]);
  const storeY = useTransform(heroProgress, [0.15, 0.25, 0.45, 0.5], ["40px", "0px", "0px", "-40px"]);
  const storeLeftX = useTransform(heroProgress, [0.15, 0.25], ["-150px", "0px"]);
  const storeRightX = useTransform(heroProgress, [0.15, 0.25], ["150px", "0px"]);

  // 3. ALPHA RUSH DETAILS 
  // Fades in slowly (0.5->0.6), STAYS VISIBLE FOR A LONG TIME (0.6->0.85), Fades out (0.85->0.95)
  const alphaOpacity = useTransform(heroProgress, [0.5, 0.6, 0.85, 0.95], [0, 1, 1, 0]);
  const alphaY = useTransform(heroProgress, [0.5, 0.6, 0.85, 0.95], ["40px", "0px", "0px", "-40px"]);

  // 4. CAROUSEL
  const { scrollYProgress: carouselProgress } = useScroll({
    target: carouselRef,
    offset: ["start end", "end start"],
  });

  const menX = useTransform(carouselProgress, [0, 1], ["0%", "-30%"]);
  const womenX = useTransform(carouselProgress, [0, 1], ["-30%", "0%"]);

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
      
      {/* IMMERSIVE HERO WRAPPER (600vh for massive scroll space = slower, perfectly timed text) */}
      <section ref={heroRef} className="relative h-[600vh] z-10">
        
        {/* SECTION 1: TITLE (Not sticky! It stays at the very top and naturally scrolls away) */}
        <div className="absolute top-0 left-0 w-full h-screen flex justify-center pt-[20vh] z-30 pointer-events-none">
          <div className="text-center">
            <h1 className="font-serif text-5xl md:text-8xl tracking-[0.1em] font-light text-[#BFA373]">
              AMOUR
            </h1>
            <h1 className="font-serif text-5xl md:text-8xl tracking-[0.1em] font-light text-white mt-2">
              ESSENCE
            </h1>
            <p className="tracking-[0.4em] uppercase text-[9px] md:text-xs mt-8 text-[#BFA373]/70">
              Scroll to Experience
            </p>
            <div className="w-[1px] h-12 bg-gradient-to-b from-[#BFA373]/50 to-transparent mx-auto mt-6" />
          </div>
        </div>

        {/* STICKY CONTAINER (Holds the bottle and text sections on screen while scrolling) */}
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center">
          
          {/* BACKGROUND GLOW */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[80vw] h-[80vw] md:w-[40vw] md:h-[40vw] bg-[#BFA373]/10 blur-[120px] rounded-full" />
          </div>

          {/* MAIN BOTTLE (Starts centered, then moves up to top half) */}
          <div className="absolute z-20 top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex justify-center pointer-events-none">
            <motion.div 
              style={{ scale: bottleScale, y: bottleY, opacity: bottleOpacity }}
              className="flex flex-col items-center w-full"
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} 
                className="w-[85vw] max-w-[380px] md:max-w-[450px] relative group pointer-events-auto"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                  <img 
                    src="/alpha-rush-cinematic.jfif" 
                    alt="Alpha Rush Fragrance" 
                    className="w-full h-full object-cover relative z-10"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-black/40 to-transparent z-20 opacity-90" />
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* TEXT OVERLAYS (Positioned safely below the elevated bottle) */}
          <div className="absolute z-40 top-[68%] w-full flex justify-center pointer-events-none px-4">
            
            {/* SECTION 2: STORE DESCRIPTION */}
            <motion.div 
              style={{ opacity: storeOpacity, y: storeY }}
              className="absolute w-[90%] md:w-[600px] text-center"
            >
              <h2 className="font-serif text-2xl md:text-4xl text-white mb-4 font-light drop-shadow-md flex justify-center flex-wrap gap-x-2 md:gap-x-3 overflow-hidden">
                <motion.span style={{ x: storeLeftX, display: "inline-block" }}>THE PINNACLE</motion.span>
                <motion.span style={{ x: storeRightX, display: "inline-block" }} className="text-[#BFA373] italic">OF LUXURY</motion.span>
              </h2>
              <p className="text-white/80 font-light tracking-wide text-xs md:text-sm leading-relaxed max-w-[450px] mx-auto drop-shadow-md mt-4">
                Welcome to Amour Essence. We curate the world's most exquisite and rare artisanal fragrances, designed to leave an unforgettable trail and an undeniable statement wherever you go.
              </p>
              <Link 
                href="/shop" 
                className="inline-block px-10 py-3 bg-[#BFA373]/10 border border-[#BFA373]/50 text-[#BFA373] text-[9px] font-semibold uppercase tracking-[0.3em] hover:bg-[#BFA373] hover:text-[#030303] transition-colors duration-500 rounded-sm shadow-xl mt-8 pointer-events-auto"
              >
                Explore Collection
              </Link>
            </motion.div>

            {/* SECTION 3: ALPHA RUSH SPECIFIC */}
            <motion.div 
              style={{ opacity: alphaOpacity, y: alphaY }}
              className="absolute w-[90%] md:w-[650px] text-center"
            >
              <h2 className="font-serif text-3xl md:text-5xl text-[#BFA373] mb-4 font-light drop-shadow-md tracking-widest uppercase">
                Alpha Rush
              </h2>
              <p className="text-white/90 font-light tracking-wide text-sm md:text-base leading-relaxed max-w-[550px] mx-auto drop-shadow-lg mt-4">
                Command the room. Become the undeniable center of attraction. A boldly unapologetic fragrance engineered with profound strength and raw magnetism, forged exclusively for the uncompromising individual.
              </p>
              <div className="flex flex-wrap justify-center gap-3 mt-8 text-[9px] uppercase tracking-[0.2em] font-mono text-white/70">
                <span className="border border-[#BFA373]/30 bg-black/40 px-4 py-2 rounded-sm backdrop-blur-md">Magnetic</span>
                <span className="border border-[#BFA373]/30 bg-black/40 px-4 py-2 rounded-sm backdrop-blur-md">Bold</span>
                <span className="border border-[#BFA373]/30 bg-black/40 px-4 py-2 rounded-sm backdrop-blur-md">Dominant</span>
              </div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* 4. THE COLLECTIONS GALLERY */}
      <section ref={carouselRef} className="relative h-[200vh] bg-[#030303] z-10 border-t border-white/5">
        <div className="sticky top-0 h-screen w-full flex flex-col justify-center overflow-hidden py-10">
          
          <div className="text-center mb-16 relative z-20">
            <h2 className="font-serif text-2xl md:text-3xl tracking-[0.2em] uppercase text-white font-light">Discover Bestsellers</h2>
            <div className="w-8 h-[1px] bg-[#BFA373]/50 mx-auto mt-6" />
          </div>

          <div className="flex flex-col gap-12 md:gap-20">
            {/* Men's Row */}
            <div className="relative w-full">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 pointer-events-none hidden md:block">
                <h3 className="font-serif text-5xl text-white/5 -rotate-90">HOMME</h3>
              </div>
              <motion.div style={{ x: menX }} className="flex gap-6 w-max pl-[10vw] md:pl-[15vw]">
                {mensProducts.length > 0 ? mensProducts.map((p) => (
                  <Link href={\`/shop/\${p.slug}\`} key={\`m-\${p.id}\`} className="block w-[200px] md:w-[260px] group">
                    <div className="aspect-[3/4] bg-[#0A0A0A] border border-white/5 group-hover:border-[#BFA373]/30 flex items-center justify-center transition-all duration-500 relative overflow-hidden">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-700" referrerPolicy="no-referrer" />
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
              <motion.div style={{ x: womenX }} className="flex gap-6 w-max pl-[5vw]">
                {womensProducts.length > 0 ? womensProducts.map((p) => (
                  <Link href={\`/shop/\${p.slug}\`} key={\`w-\${p.id}\`} className="block w-[200px] md:w-[260px] group">
                    <div className="aspect-[3/4] bg-[#0A0A0A] border border-white/5 group-hover:border-[#BFA373]/30 flex items-center justify-center transition-all duration-500 relative overflow-hidden">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-700" referrerPolicy="no-referrer" />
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
