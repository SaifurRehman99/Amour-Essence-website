import { useState, useEffect } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartDrawer from "@/components/cart/CartDrawer";
import FragranceConsultant from "@/components/ai/FragranceConsultant";
import HomePage from "@/app/page";
import ShopPage from "@/app/shop/page";
import ProductDetailPage from "@/app/shop/[slug]/page";
import CheckoutPage from "@/app/checkout/page";
import WishlistPage from "@/app/wishlist/page";
import LoginPage from "@/app/login/page";
import AdminDashboard from "@/app/admin/page";
import AdminProductsPage from "@/app/admin/products/page";
import { getAdminSession } from "@/lib/auth/adminAuth";

export default function App() {
  const [currentPath, setCurrentPath] = useState(() => (typeof window !== 'undefined' ? window.location.pathname : '/'));
  const [session, setSession] = useState(() => getAdminSession());

  useEffect(() => {
    const onLocationChange = (e?: PopStateEvent) => {
      setCurrentPath(window.location.pathname);
      setSession(getAdminSession());
      const shouldScroll = e?.state?.scroll ?? window.history.state?.scroll;
      if (shouldScroll !== false) {
        window.scrollTo(0, 0);
      }
    };

    const onSessionChange = () => {
      setSession(getAdminSession());
    };

    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('admin-session-change', onSessionChange);
    window.addEventListener('storage', onSessionChange);

    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('admin-session-change', onSessionChange);
      window.removeEventListener('storage', onSessionChange);
    };
  }, []);

  const isAdminOrLogin = currentPath.startsWith('/admin') || currentPath === '/login';

  const refreshSession = () => {
    setSession(getAdminSession());
  };

  const renderCurrentView = () => {
    if (currentPath === '/login') {
      if (session.valid) {
        return <AdminDashboard />;
      }
      return <LoginPage onLoginSuccess={refreshSession} />;
    }

    if (currentPath === '/admin/products') {
      if (!session.valid) {
        return <LoginPage onLoginSuccess={refreshSession} />;
      }
      return <AdminProductsPage />;
    }

    if (currentPath === '/admin' || currentPath.startsWith('/admin')) {
      if (!session.valid) {
        return <LoginPage onLoginSuccess={refreshSession} />;
      }
      return <AdminDashboard />;
    }

    if (currentPath === '/' || currentPath === '') {
      return <HomePage />;
    }
    
    if (currentPath.startsWith('/shop/') && currentPath.length > 6) {
      const slug = currentPath.replace('/shop/', '').split('?')[0];
      return <ProductDetailPage params={{ slug }} />;
    }

    if (currentPath === '/shop' || currentPath.startsWith('/shop')) {
      return <ShopPage />;
    }

    if (currentPath === '/wishlist') {
      return <WishlistPage />;
    }

    if (currentPath === '/checkout') {
      return <CheckoutPage />;
    }

    // Default to Home
    return <HomePage />;
  };

  return (
    <div
      className={`antialiased min-h-screen flex flex-col font-sans relative overflow-x-clip ${
        isAdminOrLogin
          ? "bg-[#020203] text-slate-300 selection:bg-indigo-500 selection:text-white"
          : "bg-[#FBF8F3] text-[#2E211C] selection:bg-[#2E211C] selection:text-[#FBF8F3] font-medium text-base"
      }`}
    >
      {/* Keep ambient background only on admin/login so customer storefront has zero colored glows */}
      {isAdminOrLogin && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute top-[-20%] left-[10%] w-[80vw] h-[80vw] max-w-[800px] max-h-[800px] bg-[radial-gradient(circle,rgba(49,46,129,0.15)_0%,transparent_70%)] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60vw] h-[60vw] max-w-[600px] max-h-[600px] bg-[radial-gradient(circle,rgba(88,28,135,0.1)_0%,transparent_70%)] rounded-full" />
          <div className="absolute top-[30%] right-[10%] w-[40vw] h-[40vw] max-w-[400px] max-h-[400px] bg-[radial-gradient(circle,rgba(79,70,229,0.05)_0%,transparent_70%)] rounded-full" />
        </div>
      )}

      {!isAdminOrLogin && <Header />}
      {!isAdminOrLogin && <CartDrawer />}
      <main className="flex-grow relative z-10">
        {renderCurrentView()}
      </main>
      {!isAdminOrLogin && <FragranceConsultant />}
      {!isAdminOrLogin && <Footer />}
    </div>
  );
}
