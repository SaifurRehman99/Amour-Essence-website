"use client";

import { useState, useEffect } from "react";
import { X, Tag } from "lucide-react";

export default function PromoPopup() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Check if the user has already seen and closed the popup
    const hasSeenPromo = sessionStorage.getItem("ae_promo_seen");
    
    if (!hasSeenPromo) {
      // Delay popup by 2 seconds after page load
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    setIsOpen(false);
    sessionStorage.setItem("ae_promo_seen", "true");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#2E211C]/50 backdrop-blur-md font-sans">
      <div className="bg-[#FBF8F3] border border-[#A07C52]/40 p-6 md:p-8 max-w-sm w-full relative shadow-2xl rounded-2xl animate-in fade-in zoom-in duration-300">
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 text-[#2E211C] transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
        
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-[#E9DFD1] rounded-full flex items-center justify-center mb-4 text-[#A07C52] border border-[#A07C52]/40">
            <Tag size={20} />
          </div>
          
          <h2 className="font-serif font-bold text-2xl sm:text-3xl text-[#2E211C] mb-2 uppercase tracking-wide">Exclusive Privilège</h2>
          <p className="text-[#2E211C] text-base font-medium leading-relaxed mb-6">
            Elevate your presence. Enjoy 10% off your entire luxury fragrance order today with code:
          </p>
          
          <div className="w-full border border-[#A07C52]/50 bg-[#E9DFD1] rounded-xl p-3 mb-6 relative group overflow-hidden">
            <span className="relative z-10 font-sans tracking-[0.06em] text-xl text-[#2E211C] font-bold">
              AMOUR10
            </span>
          </div>
          
          <button 
            onClick={handleClose}
            className="w-full bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] py-3 text-sm uppercase tracking-[0.04em] font-semibold rounded-xl transition-all cursor-pointer"
          >
            Claim Privilege
          </button>
        </div>
      </div>
    </div>
  );
}