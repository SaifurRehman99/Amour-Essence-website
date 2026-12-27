"use client";
import { motion, AnimatePresence } from "framer-motion";
import { X, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { DISCOUNT_PERCENT } from "@/lib/utils/pricing";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CartDrawer() {
  const { items, isCartOpen, closeCart, updateQuantity, removeItem } = useCartStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

  if (!mounted) return null;
  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeCart} className="fixed inset-0 z-50 bg-[#2E211C]/45 backdrop-blur-sm" />
          <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }} className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#FBF8F3] border-l border-[#A07C52]/35 shadow-xl flex flex-col font-sans">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-[#A07C52]/25">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#E9DFD1] border border-[#A07C52]/35 flex items-center justify-center text-[#2E211C] shrink-0">
                  <ShoppingBag size={15} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-serif font-bold text-xl sm:text-2xl text-[#2E211C] tracking-wide uppercase">Fragrance Bag</h2>
                    <span className="text-sm font-sans font-semibold bg-[#2E211C] text-[#FBF8F3] px-2 py-0.5 rounded uppercase tracking-[0.04em]">
                      {DISCOUNT_PERCENT}% OFF
                    </span>
                  </div>
                  <span className="text-sm font-sans font-medium text-[#2E211C] tracking-normal uppercase block">{items.length} Perfume Selection(s)</span>
                </div>
              </div>
              <button onClick={closeCart} className="text-[#2E211C] p-2 rounded-lg hover:bg-[#E9DFD1] transition-colors cursor-pointer" aria-label="Close Bag"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
              {items.length === 0 ? (
                <div className="text-center py-16 space-y-4 border border-[#A07C52]/25 rounded-2xl bg-[#E9DFD1]/45 px-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/25 flex items-center justify-center mx-auto text-[#A07C52]">
                    <ShoppingBag size={22} />
                  </div>
                  <p className="text-[#2E211C] text-base font-medium font-sans uppercase tracking-[0.04em]">Your fragrance bag is empty</p>
                  <Link href="/shop" onClick={closeCart} className="inline-block text-sm uppercase tracking-[0.04em] text-[#FBF8F3] bg-[#2E211C] px-5 py-2.5 rounded-xl hover:bg-[#3F2E27] transition-colors font-sans font-semibold">
                    Shop Perfumes
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div key={`${item.id}-${item.size}`} className="flex justify-between items-center text-[#2E211C] bg-[#E9DFD1]/70 p-3.5 sm:p-4 rounded-xl border border-[#A07C52]/30">
                    <div className="flex-1 pr-3 min-w-0">
                      <p className="font-sans font-semibold text-[#2E211C] text-base truncate">{item.name}</p>
                      <span className="text-sm font-sans text-[#2E211C] block mt-0.5 uppercase tracking-[0.04em] font-medium">
                        {item.size?.includes("Bundle") ? item.size : `${item.size} Bottle`}
                      </span>
                      <p className="text-base text-[#2E211C] mt-1 font-sans font-semibold tabular-nums">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                        {item.quantity > 1 && (
                          <span className="text-sm text-[#2E211C] font-medium ml-1.5">
                            (Rs. {item.price.toLocaleString()} each)
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <div className="flex items-center border border-[#A07C52]/35 rounded-lg overflow-hidden bg-[#FBF8F3] text-[#2E211C]">
                        <button
                          onClick={() => {
                            if (item.quantity > 1) updateQuantity(item.id, item.size, item.quantity - 1);
                            else removeItem(item.id, item.size);
                          }}
                          className="p-2 text-[#2E211C]"
                          title="Decrease"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="px-2 text-sm font-sans font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.size, item.quantity + 1)}
                          className="p-2 text-[#2E211C]"
                          title="Increase"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      <button onClick={() => removeItem(item.id, item.size)} className="text-[#2E211C] p-1.5 rounded-lg hover:bg-[#FBF8F3] transition-colors" title="Remove">
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {items.length > 0 && (
              <div className="p-4 sm:p-6 bg-[#E9DFD1] border-t border-[#A07C52]/30 space-y-3.5">
                <div className="flex justify-between items-center text-sm font-sans font-semibold uppercase tracking-[0.04em]">
                  <span className="text-[#2E211C]">Total Valuation:</span>
                  <span className="text-[#2E211C] text-lg font-bold font-sans tabular-nums">Rs. {subtotal.toLocaleString()}</span>
                </div>
                <div className="text-sm font-sans font-medium text-[#2E211C] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52] animate-pulse" /> Free Discreet Nationwide Delivery + COD
                </div>
                <Link href="/checkout" onClick={closeCart} className="w-full flex items-center justify-center gap-2 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] py-3 rounded-xl uppercase font-semibold tracking-[0.04em] text-sm transition-all cursor-pointer">
                  Proceed to Checkout (Rs. {subtotal.toLocaleString()})
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
