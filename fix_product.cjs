const fs = require('fs');

const code = `"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getProductBySlug, Product } from "@/lib/supabase/products";
import { useCartStore } from "@/store/useCartStore";
import {
  ArrowLeft,
  ShoppingBag,
  Check,
  ShieldCheck,
  Sparkles,
  Clock,
  Wind,
  MessageCircle,
} from "lucide-react";
import ProductReviews from "@/components/shop/ProductReviews";
import Markdown from "react-markdown";

export default function ProductDetailPage({
  params,
}: {
  params?: { slug?: string };
}) {
  const routerParams = useParams();
  const router = useRouter();
  const slug = params?.slug || routerParams?.slug;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState<string>("50ml");
  const [added, setAdded] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const { addItem, openCart } = useCartStore();

  useEffect(() => {
    async function loadProduct() {
      if (!slug) return;
      const data = await getProductBySlug(slug as string);
      setProduct(data);
      setLoading(false);
    }
    loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020203] flex items-center justify-center pt-20">
        <div className="flex flex-col items-center gap-6">
          <div className="w-12 h-16 border border-indigo-500/30 rounded-lg relative flex items-center justify-center animate-pulse shadow-[0_0_15px_rgba(99,102,241,0.2)]">
            <div className="w-4 h-5 bg-indigo-500/20 border border-indigo-500/50 rounded-xs -top-5 absolute" />
          </div>
          <p className="font-mono text-xs tracking-[0.3em] uppercase text-indigo-400/60">
            Extracting Essences
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#020203] flex flex-col items-center justify-center text-center px-4 pt-20">
        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6">
          <Wind size={24} className="text-slate-500" />
        </div>
        <h2 className="font-serif text-3xl text-white mb-4 tracking-wide">
          Elixir Not Found
        </h2>
        <p className="text-slate-400 mb-8 max-w-md text-sm font-light leading-relaxed">
          The formulation you are searching for has evaporated or is no longer in
          production.
        </p>
        <Link
          href="/shop"
          className="text-xs font-mono uppercase tracking-widest text-indigo-400 hover:text-indigo-300 border border-indigo-500/30 hover:border-indigo-400/50 py-3 px-6 rounded-full transition-colors bg-indigo-900/10 hover:bg-indigo-900/20 shadow-[0_0_15px_rgba(99,102,241,0.15)]"
        >
          Return to Collection
        </Link>
      </div>
    );
  }

  const formattedPrice = new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
  }).format(product.price);

  const priceForSize = product.price;

  const allImages = [];
  if (product?.image_url) allImages.push(product.image_url);
  if (product?.additional_images && Array.isArray(product.additional_images)) {
    allImages.push(...product.additional_images);
  }
  const mainImage = allImages[activeImageIndex] || product?.image_url;

  const handleAddToCart = () => {
    addItem({
      id: product.id + "-" + selectedSize,
      name: product.name,
      price: priceForSize,
      size: selectedSize,
      image_url: product.image_url,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
    openCart();
  };

  return (
    <div className="min-h-screen bg-[#020203] pt-28 pb-20 relative">
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <div className="mb-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-400 hover:text-indigo-400 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Boutique Index
          </Link>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          
          <div className="flex flex-col gap-4">
            <div className="relative aspect-[4/5] bg-white/5 border border-white/10 rounded-2xl overflow-hidden flex items-center justify-center shadow-glass backdrop-blur-md group">
              <div className="absolute top-0 right-0 p-4 opacity-30 group-hover:opacity-70 transition-opacity pointer-events-none z-20">
                <div className="w-8 h-8 border-t border-r border-indigo-400" />
              </div>
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="text-center p-8">
                  <div className="w-24 h-40 border border-brand-gold/40 rounded-lg relative flex items-center justify-center mx-auto mb-4 bg-white/5 shadow-[0_0_20px_rgba(212,175,55,0.15)]">
                    <div className="w-8 h-10 bg-brand-gold/20 border border-brand-gold/60 rounded-xs -top-10 absolute" />
                    <span className="font-serif text-2xl tracking-widest text-brand-gold">
                      AMOUR
                    </span>
                  </div>
                </div>
              )}
              <div className="absolute top-4 left-4 bg-[#020203]/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-indigo-500/30 text-[10px] font-mono uppercase tracking-widest text-indigo-300">
                {product.gender}
              </div>
            </div>
            
            {allImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2 mt-2">
                {allImages.map((img, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => setActiveImageIndex(idx)}
                    className={\`relative w-20 h-24 flex-shrink-0 rounded-lg overflow-hidden border transition-all \${activeImageIndex === idx ? 'border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)]' : 'border-white/10 opacity-60 hover:opacity-100 hover:border-white/30'}\`}
                  >
                    <img src={img} alt={\`\${product.name} \${idx + 1}\`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-indigo-400 font-semibold">
                  {product.fragrance_family}
                </span>
              </div>
              <h1 className="font-serif text-4xl md:text-5xl text-white tracking-wide font-normal">
                {product.name}
              </h1>
              <div className="mt-4 text-2xl text-white font-mono font-light">
                {formattedPrice}
              </div>
            </div>

            <div className="text-slate-300 leading-relaxed text-sm font-light markdown-body prose prose-invert max-w-none">
              <Markdown>{product.description || "An olfactory masterpiece crafted from the rarest essential oils and aged essences, evoking timeless elegance and magnetic allure."}</Markdown>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-medium block">
                Select Bottle Size
              </label>
              <div className="flex gap-4">
                {["50ml", "100ml"].map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={\`flex-1 py-3 px-4 text-xs font-mono uppercase tracking-widest rounded-xl border transition-all \${
                      selectedSize === size
                        ? "border-indigo-500 bg-indigo-600/20 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.3)] font-semibold"
                        : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-white"
                    }\`}
                  >
                    {size} Bottle
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-3">
              <button
                onClick={handleAddToCart}
                className="w-full py-4 bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl uppercase tracking-[0.2em] font-semibold text-xs transition-all flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(99,102,241,0.5)] cursor-pointer"
              >
                {added ? <Check size={18} /> : <ShoppingBag size={18} />}
                {added ? "Added to Bag" : "Add to Bag"}
              </button>
              <a
                href={\`https://wa.me/923148197278?text=\${encodeURIComponent(
                  \`Hello Amour Essence, I am interested in ordering \${product.name} (\${selectedSize}) priced at \${formattedPrice}. Please confirm availability.\`
                )}\`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full border border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-black py-3.5 rounded-xl transition-all text-xs font-semibold uppercase tracking-widest cursor-pointer"
              >
                <MessageCircle size={16} /> Instant Order on WhatsApp
              </a>
            </div>

            <div className="p-6 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-[10px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-medium">
                  Scent Notes
                </h3>
                <span className="text-[9px] font-mono text-slate-400 uppercase">
                  Fragrance Breakdown
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 block mb-1">
                    Top Notes
                  </span>
                  <p className="text-xs text-slate-200">
                    {product.top_notes?.join(", ") || "Bergamot, Citrus"}
                  </p>
                </div>
                <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 block mb-1">
                    Heart Notes
                  </span>
                  <p className="text-xs text-slate-200">
                    {product.heart_notes?.join(", ") || "Jasmine, Woods"}
                  </p>
                </div>
                <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-400 block mb-1">
                    Base Notes
                  </span>
                  <p className="text-xs text-slate-200">
                    {product.base_notes?.join(", ") || "Amber, Musk"}
                  </p>
                </div>
              </div>

              <div className="space-y-4 pt-2 font-mono">
                <div>
                  <div className="flex justify-between text-[10px] uppercase mb-1.5">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Wind size={12} className="text-indigo-400" /> Scent
                      Strength
                    </span>
                    <span className="text-indigo-300 capitalize">
                      {product.sillage}
                    </span>
                  </div>
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className={\`h-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)] \${
                        product.sillage === "intimate"
                          ? "w-1/3"
                          : product.sillage === "moderate"
                            ? "w-2/3"
                            : "w-full"
                      }\`}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] uppercase mb-1.5">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Clock size={12} className="text-indigo-400" /> How Long
                      It Lasts
                    </span>
                    <span className="text-emerald-400">
                      {product.longevity || "8+ Hours"}
                    </span>
                  </div>
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 w-[90%] shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <ProductReviews
          productSlug={product.slug}
          productName={product.name}
        />
      </div>
    </div>
  );
}
`;
fs.writeFileSync('app/shop/[slug]/page.tsx', code);
