import Link from "next/link";
import { MessageCircle, Instagram } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full bg-[#2E211C] text-[#FBF8F3] border-t border-[#A07C52]/35 pt-12 sm:pt-16 pb-16 lg:pb-10 mt-auto relative z-10 font-sans font-medium">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 xl:gap-12 mb-10 sm:mb-12">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 md:w-11 md:h-11 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105 rounded-xl bg-[#FBF8F3]/10 border border-[#A07C52]/40 shrink-0">
                <img 
                  src="/images/Gemini_Generated_Image_x25ptxx25ptxx25p_1f24b0a6.webp" 
                  alt="Amour Essence Logo" 
                  className="w-full h-full object-contain rounded-xl"
                  onError={(e) => {
                    e.currentTarget.src = '/logo.webp';
                  }}
                />
              </div>
              <h3 className="font-serif font-bold text-2xl sm:text-3xl tracking-wide text-[#FBF8F3]">AMOUR ESSENCE</h3>
            </Link>
            <p className="text-[#FBF8F3] text-base font-medium italic">&quot;Luxury fragrances that leave a lasting impression&quot;</p>
          </div>
          <div>
            <h4 className="text-[#FBF8F3] font-sans uppercase tracking-[0.04em] text-sm mb-4 sm:mb-6 font-semibold">Explore</h4>
            <ul className="space-y-2.5 sm:space-y-3">
              {[
                { label: "Shop All", href: "/shop" },
                { label: "Men's Fragrances", href: "/shop?gender=men" },
                { label: "Women's Fragrances", href: "/shop?gender=women" },
                { label: "🎁 Curated Bundles", href: "/shop?gender=bundle" },
                { label: "Best Sellers", href: "/shop?sort=price-high" },
              ].map((link) => (
                <li key={link.label}><Link href={link.href} className="text-[#FBF8F3] hover:underline underline-offset-4 text-base font-medium transition-colors">{link.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[#FBF8F3] font-sans uppercase tracking-[0.04em] text-sm mb-4 sm:mb-6 font-semibold">Customer Concierge</h4>
            <ul className="space-y-2.5 sm:space-y-3 text-base font-medium text-[#FBF8F3]">
              <li>Free Discreet Nationwide Delivery</li>
              <li>Hand-Poured Extrait Concentration</li>
              <li className="flex items-center gap-2 text-[#FBF8F3] font-medium"><span className="h-1.5 w-1.5 rounded-full bg-[#A07C52]"></span>Cash on Delivery Available</li>
            </ul>
          </div>
          <div>
            <h4 className="text-[#FBF8F3] font-sans uppercase tracking-[0.04em] text-sm mb-4 sm:mb-6 font-semibold">Connect & Inquire</h4>
            <a href="https://wa.me/923148197278" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full border border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-[#2E211C] py-3 rounded-xl transition-all text-sm font-semibold uppercase tracking-[0.04em] mb-3 sm:mb-4">
              <MessageCircle size={16} /> WhatsApp Concierge
            </a>
            <a href="https://www.instagram.com/amour_essence.co?utm_source=qr&igsi=amo3Y3F0NzBsc3Fu" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full border border-[#FBF8F3]/45 text-[#FBF8F3] hover:bg-[#FBF8F3] hover:text-[#2E211C] py-3 rounded-xl transition-all text-sm font-semibold uppercase tracking-[0.04em]">
              <Instagram size={16} /> Instagram
            </a>
          </div>
        </div>

        <div className="pt-6 sm:pt-8 border-t border-[#A07C52]/25 flex flex-col sm:flex-row justify-between items-center text-sm font-medium text-[#FBF8F3] gap-4 text-center sm:text-left">
          <p>&copy; {new Date().getFullYear()} AMOUR ESSENCE Haute Parfumerie. All rights reserved.</p>
          <div className="flex gap-6 items-center">
          </div>
        </div>
      </div>
    </footer>
  );
}
