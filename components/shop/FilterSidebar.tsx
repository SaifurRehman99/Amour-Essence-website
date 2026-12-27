"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";

type SectionKey = "gender" | "family" | "sort";

export default function FilterSidebar({ currentParams }: { currentParams: any }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    gender: Boolean(currentParams.gender),
    family: Boolean(currentParams.family),
    sort: Boolean(currentParams.sort),
  });

  useEffect(() => {
    setOpenSections((prev) => ({
      gender: prev.gender || Boolean(currentParams.gender),
      family: prev.family || Boolean(currentParams.family),
      sort: prev.sort || Boolean(currentParams.sort),
    }));
  }, [currentParams.gender, currentParams.family, currentParams.sort]);

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFilter = useCallback((name: string, value: string) => {
    const currentSearch =
      typeof window !== "undefined" ? window.location.search : searchParams.toString();
    const params = new URLSearchParams(currentSearch);
    const activeVal = params.get(name) || "";
    const newValue = activeVal === value ? "" : value;
    if (newValue) params.set(name, newValue);
    else params.delete(name);
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  }, [router, searchParams]);

  return (
    <div className="space-y-4 md:sticky md:top-28 bg-[#E9DFD1] p-4 md:p-6 border border-[#A07C52]/35 rounded-2xl shadow-sm">
      <div className="flex items-center justify-between pb-3 border-b border-[#A07C52]/25">
        <span className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">
          Refine Selection
        </span>
        <div className="h-2 w-2 rounded-full bg-[#A07C52]" />
      </div>

      {/* Who is it for? */}
      <div className="border-b border-[#A07C52]/20 pb-2">
        <div className="flex items-center justify-between text-[#2E211C] text-sm font-sans tracking-[0.03em] uppercase py-2 font-semibold">
          <button
            type="button"
            aria-expanded={openSections.gender}
            onClick={() => toggleSection("gender")}
            className="flex flex-1 cursor-pointer items-center justify-between text-left"
          >
            <span>Who is it for?</span>
          </button>
          <span className="flex items-center gap-2">
            {currentParams.gender && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFilter("gender", "");
                }}
                className="text-sm font-sans font-semibold text-[#2E211C] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle audience filter"
              onClick={() => toggleSection("gender")}
              className="cursor-pointer p-0.5 text-[#2E211C]"
            >
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 text-[#2E211C] ${openSections.gender ? "-rotate-180" : ""}`}
              />
            </button>
          </span>
        </div>
        {openSections.gender && (
          <ul className="space-y-2 mt-2 text-sm font-sans font-medium text-[#2E211C]">
            {[
              { id: "men", label: "Men's Perfumes" },
              { id: "women", label: "Women's Perfumes" },
              { id: "bundle", label: "Bundles & Sets", isSpecial: true },
              { id: "unisex", label: "Unisex Perfumes" },
            ].map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleFilter("gender", item.id)}
                  className={`w-full text-left py-2 px-3 rounded-lg transition-all flex items-center justify-between cursor-pointer ${
                    currentParams.gender === item.id
                      ? "bg-[#2E211C] text-[#FBF8F3] border border-[#2E211C] font-semibold"
                      : item.isSpecial
                        ? "text-[#2E211C] bg-[#FBF8F3]/60 border border-[#A07C52]/30 hover:bg-[#FBF8F3]"
                        : "text-[#2E211C] hover:bg-[#FBF8F3]/75"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {item.isSpecial && <span>🎁</span>}
                    <span>{item.label}</span>
                  </span>
                  {currentParams.gender === item.id && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Scent Family */}
      <div className="border-b border-[#A07C52]/20 pb-2">
        <div className="flex items-center justify-between text-[#2E211C] text-sm font-sans tracking-[0.03em] uppercase py-2 font-semibold">
          <button
            type="button"
            aria-expanded={openSections.family}
            onClick={() => toggleSection("family")}
            className="flex flex-1 cursor-pointer items-center justify-between text-left"
          >
            <span>Scent Family</span>
          </button>
          <span className="flex items-center gap-2">
            {currentParams.family && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFilter("family", "");
                }}
                className="text-sm font-sans font-semibold text-[#2E211C] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle scent family filter"
              onClick={() => toggleSection("family")}
              className="cursor-pointer p-0.5 text-[#2E211C]"
            >
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 text-[#2E211C] ${openSections.family ? "-rotate-180" : ""}`}
              />
            </button>
          </span>
        </div>
        {openSections.family && (
          <ul className="space-y-2 mt-2 text-sm font-sans font-medium text-[#2E211C]">
            {[
              { id: "Woody Spicy", label: "Woody & Spicy" },
              { id: "Fresh Citrus", label: "Fresh & Citrus" },
              { id: "Oriental Woody", label: "Rich & Warm" },
              { id: "Floral Fruity", label: "Floral & Sweet" },
              { id: "Oriental Gourmand", label: "Sweet & Cozy" },
            ].map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => handleFilter("family", f.id)}
                  className={`w-full text-left py-2 px-3 rounded-lg transition-all flex items-center justify-between cursor-pointer ${
                    currentParams.family === f.id
                      ? "bg-[#2E211C] text-[#FBF8F3] border border-[#2E211C] font-semibold"
                      : "text-[#2E211C] hover:bg-[#FBF8F3]/75"
                  }`}
                >
                  <span>{f.label}</span>
                  {currentParams.family === f.id && <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Sort by Price */}
      <div>
        <div className="flex items-center justify-between text-[#2E211C] text-sm font-sans tracking-[0.03em] uppercase py-2 font-semibold">
          <button
            type="button"
            aria-expanded={openSections.sort}
            onClick={() => toggleSection("sort")}
            className="flex flex-1 cursor-pointer items-center justify-between text-left"
          >
            <span>Sort by Price</span>
          </button>
          <span className="flex items-center gap-2">
            {currentParams.sort && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleFilter("sort", "");
                }}
                className="text-sm font-sans font-semibold text-[#2E211C] hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              aria-label="Toggle sort by price"
              onClick={() => toggleSection("sort")}
              className="cursor-pointer p-0.5 text-[#2E211C]"
            >
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 text-[#2E211C] ${openSections.sort ? "-rotate-180" : ""}`}
              />
            </button>
          </span>
        </div>
        {openSections.sort && (
          <ul className="space-y-2 mt-2 text-sm font-sans font-medium text-[#2E211C]">
            {[
              { label: "Low to High", val: "price-low" },
              { label: "High to Low", val: "price-high" },
            ].map((s) => (
              <li key={s.val}>
                <button
                  type="button"
                  onClick={() => handleFilter("sort", s.val)}
                  className={`w-full text-left py-2 px-3 rounded-lg transition-all flex items-center justify-between cursor-pointer ${
                    currentParams.sort === s.val
                      ? "bg-[#2E211C] text-[#FBF8F3] border border-[#2E211C] font-semibold"
                      : "text-[#2E211C] hover:bg-[#FBF8F3]/75"
                  }`}
                >
                  <span>{s.label}</span>
                  {currentParams.sort === s.val && <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
