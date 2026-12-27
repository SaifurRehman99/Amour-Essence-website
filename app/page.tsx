"use client";

import { useEffect, useRef, useState } from "react";
import { getProducts, Product, subscribeToCatalogUpdates } from "@/lib/supabase/products";
import CinematicHero from "@/components/home/CinematicHero";
import PinnedStorytelling from "@/components/home/PinnedStorytelling";
import EditorialCollections from "@/components/home/EditorialCollections";
import FragranceCategories from "@/components/home/FragranceCategories";
import OlfactoryCompass from "@/components/home/OlfactoryCompass";
import EditorialClosing from "@/components/home/EditorialClosing";
import CompartmentNavigator from "@/components/home/CompartmentNavigator";

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const lastSyncRef = useRef(0);

  const loadData = async (forceRefresh = false) => {
    try {
      const items = await getProducts({}, forceRefresh);
      setProducts(items);
      lastSyncRef.current = Date.now();
    } catch (err) {
      console.error("Error loading products for homepage:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);

    const handleForceUpdate = () => {
      loadData(true);
    };

    const handleVisibilityOrFocus = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (Date.now() - lastSyncRef.current > 1500) {
        loadData(true);
      }
    };

    const unsubscribe = subscribeToCatalogUpdates(handleForceUpdate);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      unsubscribe();
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && products.length > 0) {
      const timer = setTimeout(() => {
        import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => {
          ScrollTrigger.refresh();
        });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [products.length]);

  return (
    <div className="bg-[#FBF8F3] w-full min-h-screen text-[#2E211C] overflow-x-clip relative selection:bg-[#2E211C] selection:text-[#FBF8F3] font-sans font-medium text-base">
      
      {/* Dynamic Viewport Compartment Quick-Navigator & Indicator */}
      <CompartmentNavigator />

      {/* 1. IMMERSIVE FULL-SCREEN HERO */}
      <CinematicHero products={products} />

      {/* 2. PINNED BRAND STORYTELLING (GSAP Timelines + ScrollTrigger) */}
      <PinnedStorytelling />

      {/* 3. EDITORIAL PRODUCT COLLECTIONS (With integrated Private Sale countdown & responsive carousel) */}
      <EditorialCollections products={products} isLoading={isLoading} />

      {/* 4. FRAGRANCE CATEGORIES (4 Editorial Portals) */}
      <FragranceCategories />

      {/* 5. INTERACTIVE OLFACTORY COMPASS & SCENT EXPLORER */}
      <OlfactoryCompass products={products} />

      {/* 6. PREMIUM CLOSING SECTION & BRAND PLEDGE */}
      <EditorialClosing />

    </div>
  );
}
