"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, User, Menu, ShieldCheck, Heart } from "lucide-react";
import MobileNav from "./MobileNav";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { openCart, items } = useCartStore();
  const { items: wishlistItems } = useWishlistStore();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery("");
    }
  };

  return (
    <>
      <header className={`fixed top-0 w-full z-40 transition-all duration-300 ${isScrolled ? "bg-[#FBF8F3]/95 backdrop-blur-xl border-b border-[#A07C52]/30 py-2 sm:py-3 shadow-sm" : "bg-[#FBF8F3]/90 backdrop-blur-md py-2 sm:py-3 lg:py-3.5 border-b border-[#A07C52]/20"}`}>
        <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <button className="lg:hidden text-[#2E211C] hover:text-[#A07C52] transition-colors cursor-pointer p-1.5 sm:p-2 -ml-1 shrink-0" onClick={() => setMobileMenuOpen(true)} aria-label="Open Navigation"><Menu size={21} /></button>
            <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink-0">
              <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105 rounded-lg sm:rounded-xl bg-[#E9DFD1]/60 border border-[#A07C52]/35 shrink-0">
                <img 
                  src="/images/Gemini_Generated_Image_x25ptxx25ptxx25p_1f24b0a6.webp" 
                  alt="Amour Essence Logo" 
                  className="w-full h-full object-contain rounded-lg sm:rounded-xl"
                  onError={(e) => {
                    e.currentTarget.src = '/logo.webp';
                  }}
                />
              </div>
              <span className="font-sans text-base sm:text-lg lg:text-xl 2xl:text-2xl font-bold tracking-[0.04em] text-[#2E211C] whitespace-nowrap shrink-0">
                AMOUR ESSENCE
              </span>
            </Link>
          </div>
          
          <nav className="hidden lg:flex items-center justify-center gap-5 xl:gap-7 2xl:gap-9 flex-1 mx-4 xl:mx-8">
            {[
              { label: "Home", href: "/" },
              { label: "Shop", href: "/shop" },
              { label: "Men", href: "/shop?gender=men" },
              { label: "Women", href: "/shop?gender=women" },
              { label: "Bundles", href: "/shop?gender=bundle", isSpecial: true },
              { label: "Collections", href: "/shop" },
            ].map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm font-semibold uppercase tracking-[0.04em] transition-all flex items-center gap-1.5 shrink-0 text-[#2E211C] hover:underline underline-offset-4 whitespace-nowrap"
              >
                {item.label}
                {item.isSpecial && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52]" />
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center justify-end gap-1.5 min-[390px]:gap-2.5 sm:gap-4 lg:gap-5 shrink-0 text-[#2E211C]">
            
            {searchOpen ? (
              <form onSubmit={handleSearchSubmit} className="hidden sm:flex relative items-center">
                <input
                  type="text"
                  autoFocus
                  placeholder="Search perfumes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
                  className="bg-[#E9DFD1]/85 border border-[#A07C52]/50 rounded-full px-4 py-1.5 text-sm font-medium text-[#2E211C] focus:outline-none focus:border-[#2E211C] focus:ring-1 focus:ring-[#2E211C] w-44 md:w-56 xl:w-64 transition-all placeholder:text-[#2E211C]"
                />
                <button type="submit" className="absolute right-3 text-[#2E211C] cursor-pointer">
                  <Search size={15} />
                </button>
              </form>
            ) : null}
            <button
              onClick={() => setSearchOpen((prev) => !prev)}
              className={`text-[#2E211C] transition-colors p-1.5 cursor-pointer ${searchOpen ? "sm:hidden" : ""}`}
              title="Search"
              aria-label="Search perfumes"
            >
              <Search size={19} className="sm:w-5 sm:h-5" />
            </button>

            {/* Wishlist Icon */}
            <Link
              href="/wishlist"
              className="text-[#2E211C] transition-colors relative p-1.5 cursor-pointer"
              title="Wishlist"
              aria-label="View Saved Wishlist Items"
            >
              <Heart size={19} className={`sm:w-5 sm:h-5 ${mounted && wishlistItems.length > 0 ? "text-[#A07C52] fill-[#A07C52]/25" : ""}`} />
              {mounted && wishlistItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#2E211C] text-[#FBF8F3] text-sm font-sans font-semibold leading-none h-5 min-w-[20px] px-1 rounded-full flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <button onClick={openCart} className="text-[#2E211C] transition-colors relative p-1.5 cursor-pointer" title="Bag" aria-label="Open Shopping Bag">
              <ShoppingBag size={19} className="sm:w-5 sm:h-5" />
              {mounted && items.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#2E211C] text-[#FBF8F3] text-sm font-sans font-semibold leading-none h-5 min-w-[20px] px-1 rounded-full flex items-center justify-center">
                  {items.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar Dropdown (Zero horizontal overflow at 360px/390px) */}
        {searchOpen && (
          <div className="sm:hidden w-full max-w-[1440px] mx-auto px-3 pt-2 pb-1">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full">
              <input
                type="text"
                autoFocus
                placeholder="Search perfumes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onBlur={() => { if (!searchQuery) setSearchOpen(false); }}
                className="w-full bg-[#E9DFD1]/90 border border-[#A07C52]/50 rounded-full pl-4 pr-10 py-2 text-sm font-medium text-[#2E211C] focus:outline-none focus:border-[#2E211C] placeholder:text-[#2E211C]"
              />
              <button type="submit" className="absolute right-3 text-[#2E211C] cursor-pointer" aria-label="Submit search">
                <Search size={16} />
              </button>
            </form>
          </div>
        )}
      </header>
      <MobileNav isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </>
  );
}
