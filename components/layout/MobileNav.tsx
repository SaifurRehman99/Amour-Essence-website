"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronRight, Heart } from "lucide-react";
import Link from "next/link";
import { useWishlistStore } from "@/store/useWishlistStore";

export default function MobileNav({ isOpen, onClose }: { isOpen: boolean; onClose: () => void; }) {
  const { items: wishlistItems } = useWishlistStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navLinks = [ 
    { name: "Home", href: "/" }, 
    { name: "Shop", href: "/shop" }, 
    { name: "Men", href: "/shop?gender=men" }, 
    { name: "Women", href: "/shop?gender=women" },
    { name: "Bundles & Sets", href: "/shop?gender=bundle" },
    { name: "Wishlist", href: "/wishlist", badge: mounted && wishlistItems.length > 0 ? wishlistItems.length : undefined }
  ];
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-[#2E211C]/40 backdrop-blur-sm" />
          <motion.div initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} className="fixed inset-y-0 left-0 z-50 w-4/5 max-w-xs bg-[#FBF8F3] border-r border-[#A07C52]/30 shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-[#A07C52]/25">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 flex items-center justify-center overflow-hidden rounded-lg bg-[#E9DFD1]/60 border border-[#A07C52]/35">
                  <img 
                    src="/images/Gemini_Generated_Image_x25ptxx25ptxx25p_1f24b0a6.webp" 
                    alt="Amour Essence Logo" 
                    className="w-full h-full object-contain rounded-lg"
                    onError={(e) => {
                      e.currentTarget.src = '/logo.webp';
                    }}
                  />
                </div>
                <span className="font-sans font-bold text-base tracking-[0.04em] text-[#2E211C]">
                  AMOUR ESSENCE
                </span>
              </div>
              <button onClick={onClose} className="p-2 text-[#2E211C] transition-colors cursor-pointer" aria-label="Close Navigation">
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-5 px-3.5 space-y-2">
              {navLinks.map((link) => (
                <Link 
                  key={link.name} 
                  href={link.href} 
                  onClick={onClose} 
                  className="flex items-center justify-between min-h-[52px] px-4 py-3.5 rounded-xl text-[#2E211C] hover:bg-[#E9DFD1] border border-transparent hover:border-[#A07C52]/30 transition-all text-base font-sans font-semibold uppercase tracking-[0.04em]"
                >
                  <span className="flex items-center gap-3">
                    {link.name === "Wishlist" && <Heart size={16} className="text-[#A07C52] fill-[#A07C52]/20" />}
                    <span>{link.name}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {link.badge ? (
                      <span className="bg-[#E9DFD1] text-[#2E211C] border border-[#A07C52]/40 text-sm font-semibold px-2.5 py-0.5 rounded-full font-sans">
                        {link.badge}
                      </span>
                    ) : null}
                    <ChevronRight size={17} className="text-[#2E211C]" />
                  </div>
                </Link>
              ))}
            </nav>
            <div className="p-5 border-t border-[#A07C52]/25 text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.04em] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#A07C52] animate-pulse" />
              <span>35% Extrait · Haute Parfumerie</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
