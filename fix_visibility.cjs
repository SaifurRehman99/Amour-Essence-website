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
  
  // Hero Scroll Animations
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const titleOpacity = useTransform(heroProgress, [0, 0.15], [1, 0]);
  const titleY = useTransform(heroProgress, [0, 0.15], [0, -50]);
  const titleDisplay = useTransform(heroProgress, (v) => v > 0.2 ? "none" : "block");
  
  const bottleScale = useTransform(heroProgress, [0, 0.2, 0.4, 0.6], [1, 1.2, 1, 0.8]);
  const bottleY = useTransform(heroProgress, [0, 0.2, 0.4, 0.6], [0, -100, -200, -300]);
  const bottleOpacity = useTransform(heroProgress, [0.5, 0.7], [1, 0]);

  // Story 1
  const story1Opacity = useTransform(heroProgress, [0.15, 0.25, 0.35], [0, 1, 0]);
  const story1Y = useTransform(heroProgress, [0.15, 0.25, 0.35], [50, 0, -50]);
  const story1Display = useTransform(heroProgress, (v) => (v > 0.1 && v < 0.4) ? "block" : "none");
  
  // Story 2
  const story2Opacity = useTransform(heroProgress, [0.35, 0.45, 0.55], [0, 1, 0]);
  const story2Y = useTransform(heroProgress, [0.35, 0.45, 0.55], [50, 0, -50]);
  const story2LeftX = useTransform(heroProgress, [0.35, 0.45], ["-100%", "0%"]);
  const story2RightX = useTransform(heroProgress, [0.35, 0.45], ["100%", "0%"]);
  const story2Display = useTransform(heroProgress, (v) => (v > 0.3 && v < 0.6) ? "block" : "none");

  // CTA
  const ctaOpacity = useTransform(heroProgress, [0.55, 0.7, 0.9], [0, 1, 0]);
  const ctaY = useTransform(heroProgress, [0.55, 0.7, 0.9], [50, 0, -50]);
  const ctaLeftX = useTransform(heroProgress, [0.55, 0.7], ["-50%", "0%"]);
  const ctaRightX = useTransform(heroProgress, [0.55, 0.7], ["50%", "0%"]);
  const ctaDisplay = useTransform(heroProgress, (v) => v > 0.5 ? "block" : "none");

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
      
      {/* 1. IMMERSIVE HERO */}
      <section ref={heroRef} className="relative h-[500vh] z-10">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col items-center">
          
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-[80vw] h-[80vw] md:w-[40vw] md:h-[40vw] bg-[#BFA373]/10 blur-[120px] rounded-full" />
          </div>

          <div className="absolute z-30 top-[20%] md:top-[25%] w-full flex justify-center pointer-events-none">
            <motion.div style={{ opacity: titleOpacity, y: titleY, display: titleDisplay }} className="px-6 text-center">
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
            </motion.div>
          </div>

          <div className="absolute z-20 top-[48%] md:top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex justify-center pointer-events-none">
            <motion.div 
              style={{ scale: bottleScale, y: bottleY, opacity: bottleOpacity }}
              className="flex flex-col items-center"
            >
              <motion.div
                animate={{ y: [0, -12, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} 
                className="w-[85vw] max-w-[400px] md:max-w-[500px] relative group pointer-events-auto"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                  <img 
                    src="/alpha-rush-cinematic.jfif" 
                    alt="Alpha Rush Fragrance" 
                    className="w-full h-full object-cover relative z-10"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#030303] via-transparent to-[#030303] z-20 opacity-90" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-transparent to-transparent z-20 opacity-100" />
                  
                  <div className="absolute bottom-6 left-0 w-full text-center z-30">
                    <h3 className="font-serif text-2xl md:text-3xl text-white tracking-widest font-light drop-shadow-lg">ALPHA RUSH</h3>
                    <p className="text-white/40 text-[8px] uppercase tracking-[0.25em] mt-2 font-mono">Extrait De Parfum</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>

          <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
            
            <motion.div 
              style={{ opacity: story1Opacity, y: story1Y, display: story1Display }}
              className="absolute w-[90%] md:w-[500px] text-center pointer-events-auto"
            >
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}>
                <span className="text-[#BFA373] text-[9px] uppercase tracking-[0.3em] mb-2 md:mb-4 block drop-shadow-sm">Chapter I</span>
                <h2 className="font-serif text-3xl md:text-5xl text-white mb-3 md:mb-5 font-light drop-shadow-md">The Awakening</h2>
                <p className="text-white/80 font-light tracking-wide text-xs md:text-sm leading-relaxed mb-4 md:mb-6 mx-auto drop-shadow-md">
                  A masterclass in tension. It opens with an aggressively bold and undeniably masculine statement. Rich, smoky woods collide with deep, warm earthy undertones to forge a signature reserved exclusively for the elite.
                </p>
                <div className="flex flex-wrap justify-center gap-2 mb-4 text-[8px] uppercase tracking-[0.2em] font-mono text-[#BFA373]/90">
                  <span className="border border-[#BFA373]/30 bg-black/40 px-3 py-1.5 rounded-sm backdrop-blur-md">Earthy</span>
                  <span className="border border-[#BFA373]/30 bg-black/40 px-3 py-1.5 rounded-sm backdrop-blur-md">Woody</span>
                  <span className="border border-[#BFA373]/30 bg-black/40 px-3 py-1.5 rounded-sm backdrop-blur-md">Smoky</span>
                  <span className="border border-[#BFA373]/30 bg-black/40 px-3 py-1.5 rounded-sm backdrop-blur-md">Warm</span>
                </div>
              </motion.div>
            </motion.div>

            <motion.div 
              style={{ opacity: story2Opacity, y: story2Y, display: story2Display }}
              className="absolute w-[90%] md:w-[600px] text-center pointer-events-auto"
            >
              <motion.div animate={{ y: [0, 5, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}>
                <span className="text-[#BFA373] text-[9px] uppercase tracking-[0.3em] mb-2 md:mb-4 block drop-shadow-sm">Chapter II</span>
                
                <h2 className="font-serif text-2xl md:text-4xl text-white mb-3 md:mb-5 font-light drop-shadow-md flex justify-center gap-[6px] md:gap-2 overflow-hidden">
                  <motion.span style={{ x: story2LeftX, display: "inline-block" }}>Unapologetic</motion.span>
                  <motion.span style={{ x: story2RightX, display: "inline-block" }} className="text-[#BFA373] italic">Presence</motion.span>
                </h2>
                <p className="text-white/80 font-light tracking-wide text-xs md:text-sm leading-relaxed mb-4 md:mb-6 max-w-[400px] mx-auto drop-shadow-md">
                  Alpha Rush is not just a fragrance—it is a declaration. Engineered for the uncompromising man, it commands the room and radiates an aura of raw, magnetic authority.
                </p>
                <div className="flex justify-center gap-3 text-[9px] uppercase font-mono text-[#BFA373]/90">
                  <span className="border border-[#BFA373]/30 bg-black/40 px-3 py-1.5 rounded-sm backdrop-blur-md">12h+ Longevity</span>
                  <span className="border border-[#BFA373]/30 bg-black/40 px-3 py-1.5 rounded-sm backdrop-blur-md">Elite Sillage</span>
                </div>
              </motion.div>
            </motion.div>

            <motion.div 
              style={{ opacity: ctaOpacity, y: ctaY, display: ctaDisplay }}
              className="absolute w-[90%] md:w-[400px] text-center pointer-events-auto"
            >
              <motion.div animate={{ y: [0, -3, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
                
                <h2 className="font-serif text-2xl md:text-3xl text-white mb-4 font-light drop-shadow-md flex justify-center gap-[6px] md:gap-2 mt-4 overflow-hidden">
                  <motion.span style={{ x: ctaLeftX, display: "inline-block" }}>Your Signature</motion.span>
                  <motion.span style={{ x: ctaRightX, display: "inline-block" }} className="text-[#BFA373] italic">Awaits</motion.span>
                </h2>
                <p className="text-white/70 font-light tracking-wide text-xs md:text-sm leading-relaxed mb-6 drop-shadow-md">
                  Premium artisanal perfumery delivered securely across Pakistan.
                </p>
                <Link 
                  href="/shop" 
                  className="inline-block px-12 py-4 bg-[#BFA373] text-[#030303] text-[10px] font-semibold uppercase tracking-[0.3em] hover:bg-white transition-colors duration-500 rounded-sm shadow-xl mt-2"
                >
                  Shop Now
                </Link>
              </motion.div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* 2. THE COLLECTIONS GALLERY */}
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
