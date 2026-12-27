"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getProductBySlug, getProducts, Product, isProductInStock, getFallbackProductImage, subscribeToCatalogUpdates } from "@/lib/supabase/products";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { calculatePricing, DISCOUNT_PERCENT } from "@/lib/utils/pricing";
import {
  ArrowLeft,
  ShoppingBag,
  Check,
  ShieldCheck,
  Sparkles,
  Clock,
  Wind,
  MessageCircle,
  Heart,
  Calendar,
  Sun,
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
  const { isInWishlist, toggleItem } = useWishlistStore();

  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    let active = true;
    async function loadProduct(forceRefresh = false) {
      if (!slug) return;
      if (!forceRefresh) {
        setLoading(true);
        setActiveImageIndex(0);
      }
      const [data, all] = await Promise.all([
        getProductBySlug(slug as string, forceRefresh),
        getProducts({}, forceRefresh)
      ]);
      if (!active) return;
      setProduct(data);
      setAllProducts(all || []);
      const isDataBundle = Boolean(data?.is_bundle === true || data?.gender?.toLowerCase() === 'bundle');
      setSelectedSize(isDataBundle ? "Full Bundle Set" : "50ml");
      setLoading(false);
    }
    loadProduct(true);

    const unsubscribe = subscribeToCatalogUpdates(() => {
      loadProduct(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF8F3] flex items-center justify-center pt-20">
        <div className="flex flex-col items-center gap-6">
          <div className="w-12 h-16 border border-[#A07C52]/50 rounded-lg relative flex items-center justify-center animate-pulse bg-[#E9DFD1]">
            <div className="w-4 h-5 bg-[#A07C52]/25 border border-[#A07C52]/60 rounded-xs -top-5 absolute" />
          </div>
          <p className="font-sans text-sm font-semibold tracking-[0.04em] uppercase text-[#2E211C]">
            Loading perfume
          </p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FBF8F3] flex flex-col items-center justify-center text-center px-4 pt-20 text-[#2E211C]">
        <div className="w-16 h-16 rounded-full bg-[#E9DFD1] border border-[#A07C52]/40 flex items-center justify-center mb-6">
          <Wind size={24} className="text-[#A07C52]" />
        </div>
        <h2 className="font-serif font-bold text-3xl text-[#2E211C] mb-4 tracking-tight">
          Perfume Not Found
        </h2>
        <p className="text-[#2E211C] mb-8 max-w-md text-base font-medium leading-relaxed">
          The perfume you are searching for is currently unavailable or out of stock.
        </p>
        <Link
          href="/shop"
          className="text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#FBF8F3] border border-[#2E211C] py-3 px-6 rounded-full transition-all bg-[#2E211C] hover:bg-[#3F2E27]"
        >
          Return to Boutique Index
        </Link>
      </div>
    );
  }

  const pricing = calculatePricing(product.price);
  const formattedPrice = pricing.formattedDiscounted;
  const priceForSize = pricing.discountedPrice;

  const rawImages: string[] = [];
  if (product?.image_url) rawImages.push(product.image_url);
  if (product?.additional_images && Array.isArray(product.additional_images)) {
    rawImages.push(...product.additional_images);
  }
  const allImages = Array.from(new Set(rawImages.filter(Boolean)));
  const mainImage = allImages[activeImageIndex] || allImages[0] || product?.image_url;

  const inStock = isProductInStock(product);

  const isBundle = product ? (product.is_bundle === true || product.gender?.toLowerCase() === 'bundle') : false;

  // If this is a bundle, find singular perfumes included in it
  const includedSingularPerfumes = isBundle && product ? allProducts.filter(p => {
    if (p.is_bundle || (p.gender || '').toLowerCase() === 'bundle') return false;
    const pName = (p.name || '').toLowerCase();
    const pSlug = (p.slug || '').toLowerCase();
    return (product.bundle_items || []).some(item => {
      const it = item.toLowerCase();
      return it.includes(pName) || pName.includes(it) || it.includes(pSlug);
    }) || (product.description || '').toLowerCase().includes(pName);
  }) : [];

  // If this is a singular perfume, find bundles that feature it
  const featuringBundles = !isBundle && product ? allProducts.filter(b => {
    const bIsBundle = b.is_bundle === true || (b.gender || '').toLowerCase() === 'bundle';
    if (!bIsBundle) return false;
    const pName = (product.name || '').toLowerCase();
    const pSlug = (product.slug || '').toLowerCase();
    return (b.bundle_items || []).some(item => {
      const it = item.toLowerCase();
      return it.includes(pName) || pName.includes(it) || it.includes(pSlug);
    }) || (b.description || '').toLowerCase().includes(pName);
  }) : [];

  const handleAddToCart = () => {
    if (!inStock) return;
    const effectiveSize = isBundle ? "Full Bundle Set" : selectedSize;
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: priceForSize,
      size: effectiveSize,
      image_url: product.image_url,
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
    openCart();
  };

  return (
    <div className="min-h-screen w-full bg-[#FBF8F3] text-[#2E211C] pt-20 sm:pt-24 lg:pt-28 pb-16 sm:pb-20 relative font-sans font-medium text-base selection:bg-[#2E211C] selection:text-[#FBF8F3]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative z-10">
        <div className="mb-5 sm:mb-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#2E211C] transition-colors py-1"
          >
            <ArrowLeft size={15} /> Back to Boutique Index
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 xl:gap-16 items-start">
          <div className="md:col-span-5 lg:col-span-5 flex flex-col gap-3 sm:gap-4">
            <div className="relative aspect-[4/4.2] sm:aspect-[4/5] max-h-[38svh] sm:max-h-none bg-[#FBF8F3] border border-[#A07C52]/30 rounded-2xl overflow-hidden flex items-center justify-center shadow-sm group">
              <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-90 transition-opacity pointer-events-none z-20">
                <div className="w-8 h-8 border-t border-r border-[#A07C52]/60" />
              </div>
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={product.name}
                  width={600}
                  height={750}
                  className="w-full h-full object-contain p-4 sm:p-8 lg:p-10 transition-transform duration-700 group-hover:scale-105 [image-rendering:auto]"
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.dataset.fallbackApplied) return;
                    img.dataset.fallbackApplied = "1";
                    img.src = getFallbackProductImage(product);
                  }}
                />
              ) : (
                <div className="text-center p-8">
                  <div className="w-24 h-40 border border-[#A07C52]/40 rounded-lg relative flex items-center justify-center mx-auto mb-4 bg-[#E9DFD1]">
                    <div className="w-8 h-10 bg-[#A07C52]/20 border border-[#A07C52]/50 rounded-xs -top-10 absolute" />
                    <span className="font-serif font-bold text-2xl tracking-[0.06em] text-[#2E211C]">
                      AMOUR
                    </span>
                  </div>
                </div>
              )}
              {(product.gender?.toLowerCase() === 'bundle' || product.is_bundle) ? (
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-[#2E211C] text-[#FBF8F3] px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full font-sans text-sm font-semibold uppercase tracking-[0.03em] shadow-sm flex items-center gap-1.5">
                  <span>🎁</span> Curated Bundle Set
                </div>
              ) : (
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-[#E9DFD1]/95 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full border border-[#A07C52]/35 text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C]">
                  {product.gender}
                </div>
              )}
            </div>

            {allImages.length > 1 && (
              <div className="flex gap-2.5 sm:gap-3 overflow-x-auto pb-2 mt-1">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-20 sm:w-20 sm:h-24 flex-shrink-0 rounded-lg overflow-hidden border transition-all cursor-pointer bg-[#FBF8F3] ${activeImageIndex === idx ? "border-[#2E211C] ring-1 ring-[#2E211C]" : "border-[#A07C52]/30 opacity-70 hover:opacity-100 hover:border-[#A07C52]"}`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} ${idx + 1}`}
                      className="w-full h-full object-cover [image-rendering:auto]"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const thumb = e.currentTarget;
                        if (thumb.dataset.fallbackApplied) return;
                        thumb.dataset.fallbackApplied = "1";
                        thumb.src = getFallbackProductImage(product);
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-7 lg:col-span-7 space-y-5 sm:space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />
                <span className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">
                  {product.fragrance_family}
                </span>
              </div>
              <h1 className="font-serif text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl text-[#2E211C] tracking-tight font-bold">
                {product.name}
              </h1>
              <div className="mt-3 sm:mt-4 flex items-center gap-2.5 sm:gap-3 flex-wrap">
                <span className="text-base sm:text-xl md:text-2xl text-[#2E211C] font-sans font-medium tabular-nums line-through">
                  {pricing.formattedOriginal}
                </span>
                <span className="px-2.5 py-1 rounded bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold tracking-[0.02em] uppercase">
                  SALE {DISCOUNT_PERCENT}% OFF
                </span>
                <span className="text-2xl sm:text-3xl md:text-4xl 2xl:text-5xl text-[#2E211C] font-sans font-bold tabular-nums">
                  {pricing.formattedDiscounted}
                </span>
                {inStock ? (
                  <span className="px-2.5 py-1 rounded bg-[#E9DFD1] border border-[#A07C52]/40 text-[#2E211C] text-sm font-sans font-semibold tracking-[0.02em] uppercase">
                    In Stock
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded bg-[#2E211C] border border-[#2E211C] text-[#FBF8F3] text-sm font-sans font-semibold tracking-[0.02em] uppercase">
                    Out of Stock
                  </span>
                )}
              </div>
            </div>

            {/* If Bundle, show list of included flacons & individual options */}
            {isBundle && (
              <div className="p-5 rounded-2xl bg-[#E9DFD1] border border-[#A07C52]/35 space-y-4 shadow-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🎁</span>
                    <span className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">
                      Curated Bundle Set
                    </span>
                  </div>
                  {product.bundle_items && (
                    <span className="px-3 py-0.5 rounded-full bg-[#FBF8F3] border border-[#A07C52]/35 text-[#2E211C] text-sm font-sans font-medium">
                      {product.bundle_items.length} Distinct Fragrances
                    </span>
                  )}
                </div>

                {Array.isArray(product.bundle_items) && product.bundle_items.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {product.bundle_items.map((item, idx) => (
                      <span key={idx} className="px-3 py-1.5 bg-[#FBF8F3] border border-[#A07C52]/30 text-[#2E211C] text-sm font-sans font-medium rounded-lg flex items-center gap-2">
                        <span className="text-[#2E211C] font-bold">✓</span> {item}
                      </span>
                    ))}
                  </div>
                )}

                {/* Dual Option: Singular perfume options for customers preferring individual bottles */}
                {includedSingularPerfumes.length > 0 && (
                  <div className="pt-3 border-t border-[#A07C52]/25 space-y-2">
                    <p className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C]">
                      Prefer to purchase individually? Singular perfume options:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {includedSingularPerfumes.map((perfume) => {
                        const pPricing = calculatePricing(perfume.price);
                        return (
                          <Link
                            key={perfume.id}
                            href={`/shop/${perfume.slug}`}
                            className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FBF8F3] border border-[#A07C52]/25 hover:border-[#A07C52] transition-all group"
                          >
                            <img
                              src={perfume.image_url || getFallbackProductImage(perfume)}
                              alt={perfume.name}
                              className="w-12 h-12 rounded-lg object-cover border border-[#A07C52]/25 flex-shrink-0"
                              onError={(e) => {
                                const thumb = e.currentTarget;
                                if (thumb.dataset.fallbackApplied) return;
                                thumb.dataset.fallbackApplied = "1";
                                thumb.src = getFallbackProductImage(perfume);
                              }}
                            />
                            <div className="min-w-0 flex-1">
                              <h4 className="text-base font-sans font-bold text-[#2E211C] truncate transition-colors">
                                {perfume.name}
                              </h4>
                              <p className="text-sm font-sans font-medium text-[#2E211C] capitalize">
                                {perfume.gender} • {perfume.fragrance_family}
                              </p>
                              <p className="text-sm font-sans font-bold text-[#2E211C]">
                                {pPricing.formattedDiscounted}
                              </p>
                            </div>
                            <span className="text-base font-semibold text-[#2E211C] group-hover:translate-x-0.5 transition-all">
                              →
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* If Singular Perfume, show whether it is available inside a Curated Bundle */}
            {!isBundle && featuringBundles.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#E9DFD1] border border-[#A07C52]/35 space-y-3 shadow-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-base">🎁</span>
                    <span className="text-sm font-sans uppercase tracking-[0.03em] text-[#2E211C] font-semibold">
                      Also Available in Curated Bundle Set
                    </span>
                  </div>
                  <span className="text-sm font-sans text-[#2E211C] font-semibold uppercase tracking-[0.03em]">
                    Bundle & Save
                  </span>
                </div>
                <p className="text-base text-[#2E211C] leading-relaxed font-medium">
                  Experience <strong className="text-[#2E211C] font-bold">{product.name}</strong> paired with complementary luxury perfumes at a special bundled price:
                </p>
                <div className="space-y-2">
                  {featuringBundles.map((bundle) => {
                    const bPricing = calculatePricing(bundle.price);
                    return (
                      <Link
                        key={bundle.id}
                        href={`/shop/${bundle.slug}`}
                        className="flex items-center justify-between p-3 rounded-xl bg-[#FBF8F3] border border-[#A07C52]/30 hover:border-[#A07C52] transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={bundle.image_url || getFallbackProductImage(bundle)}
                            alt={bundle.name}
                            className="w-12 h-12 rounded-lg object-cover border border-[#A07C52]/30 flex-shrink-0"
                            onError={(e) => {
                              const thumb = e.currentTarget;
                              if (thumb.dataset.fallbackApplied) return;
                              thumb.dataset.fallbackApplied = "1";
                              thumb.src = getFallbackProductImage(bundle);
                            }}
                          />
                          <div>
                            <h4 className="text-base font-sans text-[#2E211C] transition-colors font-bold">
                              {bundle.name}
                            </h4>
                            <p className="text-sm font-sans font-medium text-[#2E211C]">
                              {bundle.bundle_items?.length || 2} Perfumes Set
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-base font-sans font-bold text-[#2E211C]">
                            {bPricing.formattedDiscounted}
                          </div>
                          <span className="text-sm font-sans font-semibold text-[#2E211C] underline">
                            View Bundle →
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="text-[#2E211C] leading-relaxed text-base lg:text-lg font-medium markdown-body prose prose-p:text-[#2E211C] prose-strong:text-[#2E211C] max-w-none">
              <Markdown>
                {product.description ||
                  "An olfactory masterpiece crafted from the rarest essential oils and aged essences, evoking timeless elegance and magnetic allure."}
              </Markdown>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold block">
                {product.is_bundle || product.gender?.toLowerCase() === 'bundle' ? "Package Format" : "Bottle Size"}
              </label>
              <div className="flex gap-4">
                {[product.is_bundle || product.gender?.toLowerCase() === 'bundle' ? "Full Bundle Set" : "50ml"].map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`flex-1 py-3.5 sm:py-3 px-4 text-sm font-sans font-semibold uppercase tracking-[0.04em] rounded-xl border transition-all cursor-pointer ${
                      selectedSize === size || (product.is_bundle && selectedSize === "50ml")
                        ? "border-[#2E211C] bg-[#2E211C] text-[#FBF8F3]"
                        : "border-[#A07C52]/35 bg-[#E9DFD1]/50 text-[#2E211C] hover:border-[#A07C52]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-3">
              <div className="flex gap-3">
                {inStock ? (
                  <button
                    onClick={handleAddToCart}
                    className="flex-1 py-4 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold uppercase tracking-[0.04em] text-sm transition-all flex items-center justify-center gap-3 shadow-sm cursor-pointer rounded-xl"
                  >
                    {added ? <Check size={18} /> : <ShoppingBag size={18} />}
                    {added ? "Added to Bag" : "Add to Bag"}
                  </button>
                ) : (
                  <button
                    disabled
                    className="flex-1 py-4 bg-[#E9DFD1] border border-[#A07C52]/30 text-[#2E211C] opacity-65 rounded-xl uppercase tracking-[0.04em] font-semibold text-sm cursor-not-allowed flex items-center justify-center gap-3 shadow-none"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#A07C52]" />
                    Out of Stock - Unavailable
                  </button>
                )}
                <button
                  onClick={() => toggleItem(product)}
                  title={isInWishlist(product.id) ? "Remove from Wishlist" : "Save to Wishlist"}
                  aria-label={isInWishlist(product.id) ? "Remove from Wishlist" : "Save to Wishlist"}
                  className={`px-4 py-4 rounded-xl border transition-all duration-300 flex items-center justify-center cursor-pointer ${
                    isInWishlist(product.id)
                      ? "bg-[#2E211C] border-[#2E211C] text-[#FBF8F3]"
                      : "bg-[#E9DFD1]/60 border-[#A07C52]/35 text-[#2E211C] hover:bg-[#E9DFD1]"
                  }`}
                >
                  <Heart
                    size={22}
                    className={`transition-transform duration-300 ${isInWishlist(product.id) ? "fill-[#FBF8F3] text-[#FBF8F3] scale-110" : ""}`}
                  />
                </button>
              </div>
              <a
                href={`https://wa.me/923148197278?text=${encodeURIComponent(
                  `Hello Amour Essence, I am interested in ordering ${product.name} (${selectedSize}) priced at ${formattedPrice}. Please confirm availability.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full border border-[#15803D] text-[#15803D] hover:bg-[#25D366] hover:text-[#FBF8F3] py-4 sm:py-3.5 rounded-xl transition-all text-sm font-sans font-semibold uppercase tracking-[0.04em] cursor-pointer"
              >
                <MessageCircle size={17} /> Instant Order on WhatsApp
              </a>
              <p className="text-center text-sm font-sans font-medium text-[#2E211C] mt-3">
                Free discreet nationwide delivery · Cash on delivery available
              </p>
            </div>

            <div className="p-5 sm:p-6 bg-[#E9DFD1]/65 border border-[#A07C52]/30 rounded-2xl space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#A07C52]/25 pb-3">
                <h3 className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">
                  Fragrance Profile &amp; Notes
                </h3>
                {product.fragrance_family && (
                  <span className="text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em]">
                    {product.fragrance_family}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#FBF8F3] p-4 rounded-xl border border-[#A07C52]/25">
                  <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] block mb-1">
                    Top Notes
                  </span>
                  <p className="text-base font-medium text-[#2E211C]">
                    {product.top_notes?.join(", ") || "Bergamot, Citrus"}
                  </p>
                </div>
                <div className="bg-[#FBF8F3] p-4 rounded-xl border border-[#A07C52]/25">
                  <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] block mb-1">
                    Heart Notes
                  </span>
                  <p className="text-base font-medium text-[#2E211C]">
                    {product.heart_notes?.join(", ") || "Jasmine, Woods"}
                  </p>
                </div>
                <div className="bg-[#FBF8F3] p-4 rounded-xl border border-[#A07C52]/25">
                  <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] block mb-1">
                    Base Notes
                  </span>
                  <p className="text-base font-medium text-[#2E211C]">
                    {product.base_notes?.join(", ") || "Amber, Musk"}
                  </p>
                </div>
              </div>

              {(Boolean(product.occasion && product.occasion.length > 0) ||
                Boolean(product.recommended_seasons) ||
                Boolean(product.fragrance_personality) ||
                Boolean(product.customer_appeal)) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {product.occasion && product.occasion.length > 0 && (
                    <div className="bg-[#FBF8F3] p-4 rounded-xl border border-[#A07C52]/25">
                      <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] flex items-center gap-1.5 mb-1.5">
                        <Calendar size={14} className="text-[#A07C52]" /> Best Occasions to Wear
                      </span>
                      <p className="text-base font-medium text-[#2E211C] leading-relaxed">
                        {product.occasion.join(", ")}
                      </p>
                    </div>
                  )}

                  {product.recommended_seasons && (
                    <div className="bg-[#FBF8F3] p-4 rounded-xl border border-[#A07C52]/25">
                      <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] flex items-center gap-1.5 mb-1.5">
                        <Sun size={14} className="text-[#A07C52]" /> Recommended Seasons
                      </span>
                      <p className="text-base font-medium text-[#2E211C] leading-relaxed">
                        {product.recommended_seasons}
                      </p>
                    </div>
                  )}

                  {(product.fragrance_personality || product.customer_appeal) && (
                    <div className="sm:col-span-2 bg-[#FBF8F3] p-4 rounded-xl border border-[#A07C52]/25 space-y-2">
                      <span className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] flex items-center gap-1.5">
                        <Sparkles size={14} className="text-[#A07C52]" /> Personality &amp; Appeal
                      </span>
                      {product.fragrance_personality && (
                        <p className="text-base font-semibold text-[#2E211C]">
                          {product.fragrance_personality}
                        </p>
                      )}
                      {product.customer_appeal && (
                        <p className="text-base font-medium text-[#2E211C] leading-relaxed">
                          {product.customer_appeal}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-4 pt-2 font-sans">
                <div>
                  <div className="flex justify-between text-sm font-medium uppercase mb-1.5">
                    <span className="text-[#2E211C] flex items-center gap-1.5">
                      <Wind size={13} className="text-[#A07C52]" /> Scent
                      Strength
                    </span>
                    <span className="text-[#2E211C] font-semibold capitalize">
                      {product.sillage}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                    <div
                      className={`h-full bg-[#A07C52] ${
                        product.sillage === "intimate"
                          ? "w-1/3"
                          : product.sillage === "moderate"
                            ? "w-2/3"
                            : "w-full"
                      }`}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm font-medium uppercase mb-1.5">
                    <span className="text-[#2E211C] flex items-center gap-1.5">
                      <Clock size={13} className="text-[#A07C52]" /> How Long
                      It Lasts
                    </span>
                    <span className="text-[#2E211C] font-semibold">
                      {product.longevity || "8+ Hours"}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#FBF8F3] rounded-full overflow-hidden border border-[#A07C52]/20">
                    <div className="h-full bg-[#2E211C] w-[90%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <ProductReviews productSlug={product.slug} productName={product.name} />
      </div>
    </div>
  );
}
