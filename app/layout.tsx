import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cormorant_Garamond } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/cart/CartDrawer";
import FragranceConsultant from "@/components/ai/FragranceConsultant";
import PromoPopup from "@/components/ui/PromoPopup";
import SmoothScrollProvider from "@/components/providers/SmoothScrollProvider";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ 
  subsets: ["latin"], 
  weight: ["500", "600", "700"],
  variable: "--font-sans",
  display: "swap"
});

const cormorant = Cormorant_Garamond({ 
  subsets: ["latin"], 
  weight: ["700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap"
});

export const viewport: Viewport = { themeColor: "#FBF8F3", colorScheme: "light" };

export const metadata: Metadata = {
  title: { template: "%s | Amour Essence", default: "Amour Essence | Luxury Perfumes & Signature Scents" },
  description: "Handcrafted luxury perfumes with 35% pure perfume oils, lasting 12+ hours with free delivery across Pakistan.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${cormorant.variable}`}>
      <body className="bg-[#FBF8F3] text-[#2E211C] antialiased min-h-screen flex flex-col selection:bg-[#2E211C] selection:text-[#FBF8F3] font-sans font-medium text-base">
        <SmoothScrollProvider>
          <Header />
          <CartDrawer />
          <PromoPopup />
          <main className="flex-grow">{children}</main>
          <FragranceConsultant />
          <Footer />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
