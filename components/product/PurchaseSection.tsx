"use client";
import { useState } from "react";
import { ShoppingBag, Check, MessageCircle } from "lucide-react";
import type { Product } from "@/lib/supabase/products";
import { calculatePricing, DISCOUNT_PERCENT } from "@/lib/utils/pricing";

interface PurchaseSectionProps {
  product: Product;
  selectedSize?: string;
  onAddToCart?: (size: string) => void;
}

export default function PurchaseSection({
  product,
  selectedSize: initialSize = "100ml",
  onAddToCart
}: PurchaseSectionProps) {
  const isBundle = product.is_bundle || product.gender?.toLowerCase() === 'bundle';
  const [size, setSize] = useState(isBundle ? "Bundle Set" : initialSize);
  const [added, setAdded] = useState(false);

  const basePrice = isBundle 
    ? product.price 
    : size === "50ml" ? Math.round(product.price * 0.65) : product.price;
  const pricing = calculatePricing(basePrice);
  const price = pricing.discountedPrice;

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(size);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const whatsappMessage = encodeURIComponent(
    `Hello Amour Essence, I would like to order ${product.name} (${size}) on sale (${DISCOUNT_PERCENT}% off) for Rs. ${price.toLocaleString()}. Please assist me with Cash on Delivery.`
  );

  return (
    <div className="space-y-6">
      {/* Volume / Package selection */}
      <div className="space-y-3">
        <label className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold block">
          {isBundle ? "Package Format" : "Select Bottle Size"}
        </label>
        <div className="flex gap-4">
          {(isBundle ? ["Curated Bundle Set"] : ["50ml", "100ml"]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`flex-1 py-3 px-4 text-sm font-sans font-semibold uppercase tracking-[0.04em] rounded-xl border transition-all cursor-pointer ${
                size === s || (isBundle && size === "Bundle Set")
                  ? "border-[#2E211C] bg-[#2E211C] text-[#FBF8F3]"
                  : "border-[#A07C52]/35 bg-[#E9DFD1]/50 text-[#2E211C] hover:border-[#A07C52] hover:bg-[#E9DFD1]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#2E211C] font-sans font-medium tabular-nums line-through">
              {pricing.formattedOriginal}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold tracking-[0.02em] uppercase">
              SALE {DISCOUNT_PERCENT}% OFF
            </span>
          </div>
          <span className="text-base font-sans font-bold tabular-nums text-[#2E211C]">
            {pricing.formattedDiscounted}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="w-full py-4 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] rounded-xl uppercase tracking-[0.04em] font-semibold text-sm transition-all flex items-center justify-center gap-3 shadow-sm cursor-pointer"
        >
          {added ? <Check size={18} /> : <ShoppingBag size={18} />}
          {added ? "Added to Bag" : `Add to Bag • ${pricing.formattedDiscounted}`}
        </button>

        <a
          href={`https://wa.me/923148197278?text=${whatsappMessage}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full border border-[#15803D] text-[#15803D] hover:bg-[#25D366] hover:text-[#FBF8F3] py-3.5 rounded-xl transition-all text-sm font-sans font-semibold uppercase tracking-[0.04em] cursor-pointer"
        >
          <MessageCircle size={16} /> Order on WhatsApp
        </a>
      </div>
    </div>
  );
}
