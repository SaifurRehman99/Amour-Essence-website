"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getProducts, Product, subscribeToCatalogUpdates } from "@/lib/supabase/products";
import ProductCard from "@/components/shop/ProductCard";
import FilterSidebar from "@/components/shop/FilterSidebar";

export default function ShopPage({ searchParams }: { searchParams?: { [key: string]: string | string[] | undefined } }) {
  const urlParams = useSearchParams();

  const gender = typeof searchParams?.gender === 'string' ? searchParams.gender : urlParams.get('gender') || undefined;
  const family = typeof searchParams?.family === 'string' ? searchParams.family : urlParams.get('family') || undefined;
  const sort = typeof searchParams?.sort === 'string' ? searchParams.sort : urlParams.get('sort') || undefined;
  const search = typeof searchParams?.search === 'string' ? searchParams.search : urlParams.get('search') || undefined;

  const currentParams = { gender, family, sort, search };
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const lastSyncRef = useRef(0);

  useEffect(() => {
    let isMounted = true;
    const fetchCatalog = (forceRefresh = false, showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      getProducts({ gender, family, sort, search }, forceRefresh).then((data) => {
        if (isMounted) {
          setProducts(data);
          setLoading(false);
          lastSyncRef.current = Date.now();
        }
      });
    };

    const isInitialLoad = lastSyncRef.current === 0;
    fetchCatalog(isInitialLoad, isInitialLoad);

    const handleForceUpdate = () => {
      fetchCatalog(true);
    };

    const handleVisibilityOrFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (Date.now() - lastSyncRef.current > 1500) {
        fetchCatalog(true);
      }
    };

    const unsubscribe = subscribeToCatalogUpdates(handleForceUpdate);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [gender, family, sort, search]);

  return (
    <div className="min-h-screen w-full bg-[#FBF8F3] pt-20 sm:pt-24 lg:pt-28 pb-16 sm:pb-20 relative text-[#2E211C] selection:bg-[#2E211C] selection:text-[#FBF8F3] font-sans font-medium text-base">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative z-10">
        <header className="mb-6 sm:mb-10 border-b border-[#A07C52]/30 pb-6 sm:pb-8 flex flex-col items-center text-center 2xl:flex-row 2xl:items-end 2xl:justify-between 2xl:text-left gap-4">
          <div>
            <div className="inline-flex items-center justify-center 2xl:justify-start gap-2 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />
              <span className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">
                Haute Parfumerie · 35% Extrait
              </span>
            </div>
            <h1 className="font-serif font-bold text-2xl min-[390px]:text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl text-[#2E211C] tracking-tight uppercase">
              {search 
                ? `Search: ${search}` 
                : gender?.toLowerCase() === 'bundle'
                  ? "Fragrance Bundles & Sets"
                  : gender?.toLowerCase() === 'men'
                    ? "Men's Collection"
                    : gender?.toLowerCase() === 'women'
                      ? "Women's Collection"
                      : "The Complete Catalogue"}
            </h1>
          </div>
          <div className="text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C] flex items-center gap-2 bg-[#E9DFD1] px-3.5 py-1.5 rounded-full border border-[#A07C52]/35 shrink-0">
            <span>Perfumes:</span>
            <span className="text-[#2E211C] font-bold">{products.length}</span>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-6 lg:gap-10 xl:gap-12">
          <aside className="w-full md:w-56 lg:w-64 xl:w-72 flex-shrink-0">
            <FilterSidebar currentParams={currentParams} />
          </aside>
          
          <main className="flex-1 min-w-0">
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 xl:gap-7">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="aspect-[4/5] bg-[#E9DFD1]/65 border border-[#A07C52]/25 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20 sm:py-24 text-[#2E211C] border border-[#A07C52]/30 rounded-2xl bg-[#E9DFD1]/55 px-4">
                <p className="font-sans text-base font-medium">No perfumes matched your selected filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 xl:gap-7">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
