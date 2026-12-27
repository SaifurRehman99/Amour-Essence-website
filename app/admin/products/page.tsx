"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit2, Trash2, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { getProducts, Product, invalidateProductCache, deleteProduct, getFallbackProductImage } from "@/lib/supabase/products";
import { getAdminAuthHeaders, getAdminSession, logoutAdmin } from "@/lib/auth/adminAuth";
import { db } from "@/lib/firebase/client";
import { doc, updateDoc } from "firebase/firestore";

export default function AdminProductsPage() {
  const router = useRouter();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'men' | 'women' | 'bundle'>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const products = await getProducts({}, true);
    setProductsList(products);
    setLoading(false);
  }, []);

  useEffect(() => {
    const session = getAdminSession();
    if (!session.valid || !session.user) {
      router.push("/login");
      return;
    }

    fetch("/api/admin/verify", {
      headers: getAdminAuthHeaders()
    })
      .then((res) => {
        if (!res.ok) {
          logoutAdmin();
          router.push("/login");
        }
      })
      .catch(() => {});

    fetchProducts();
  }, [fetchProducts, router]);

  const handleFormSuccess = () => {
    setNotice(`Catalogue successfully updated.`);
    setTimeout(() => setNotice(null), 4000);
    fetchProducts(); // Refresh the list
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const executeDelete = async (id: string, name: string, slug?: string) => {
    setConfirmDeleteId(null);
    setDeletingId(id);

    // 1. Instant optimistic UI update (0ms latency, ultra-responsive)
    setProductsList(prev => prev.filter(p => p.id !== id));
    setNotice(`"${name}" permanently removed from inventory.`);
    setTimeout(() => setNotice(null), 4000);

    // 2. High-speed persistence (local registry + Firestore + server cache)
    try {
      await deleteProduct(id, slug, name);
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateStockQty = (id: string, newQty: number) => {
    const isInStock = newQty > 0;
    // 1. Instant optimistic update in local state (0ms latency)
    setProductsList(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, stock: newQty, in_stock: isInStock };
      }
      return p;
    }));

    // 2. Broadcast cache invalidation so storefront updates immediately
    invalidateProductCache();

    // 3. Fast server save in background
    fetch("/api/products/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAdminAuthHeaders()
      },
      body: JSON.stringify({
        id,
        productData: {
          stock: newQty,
          in_stock: isInStock
        }
      })
    }).catch(() => {
      updateDoc(doc(db, "products", id), {
        stock: newQty,
        in_stock: isInStock,
        updated_at: new Date().toISOString()
      }).catch(console.error);
    });
  };

  const toggleStock = (id: string, currentStock: boolean) => {
    const nextInStock = !currentStock;
    const nextQty = nextInStock ? 25 : 0;

    // 1. Instant optimistic update
    setProductsList(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, in_stock: nextInStock, stock: nextQty };
      }
      return p;
    }));

    // 2. Broadcast cache invalidation
    invalidateProductCache();

    // 3. Fast server save in background
    fetch("/api/products/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAdminAuthHeaders()
      },
      body: JSON.stringify({
        id,
        productData: {
          in_stock: nextInStock,
          stock: nextQty
        }
      })
    }).catch(() => {
      updateDoc(doc(db, "products", id), {
        in_stock: nextInStock,
        stock: nextQty,
        updated_at: new Date().toISOString()
      }).catch(console.error);
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] p-6 md:p-10 font-sans text-gray-200">
      {isFormOpen && (
        <ProductForm 
          initialData={editingProduct}
          onClose={() => {
            setIsFormOpen(false);
            setEditingProduct(null);
          }} 
          onAdd={handleFormSuccess}
        />
      )}
      
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-4 mb-2">
            <Link 
              href="/admin" 
              className="text-xs text-brand-gold hover:text-white uppercase tracking-widest flex items-center gap-1.5 transition-colors font-mono"
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </Link>
            <span className="text-gray-600">|</span>
            <Link 
              href="/" 
              className="text-xs text-slate-400 hover:text-white uppercase tracking-widest transition-colors font-mono"
            >
              Boutique Store
            </Link>
          </div>
          <h1 className="text-2xl md:text-3xl tracking-widest text-white uppercase font-serif">Product Catalogue</h1>
          <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider font-mono">
            Total Inventory: {productsList.length} articles listed
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button 
            onClick={() => {
              setEditingProduct({
                id: `bundle-${Date.now()}`,
                name: "Luxury Fragrance Duo",
                slug: "luxury-fragrance-duo",
                price: 5999,
                compare_at_price: 9000,
                stock: 15,
                in_stock: true,
                gender: "bundle",
                is_bundle: true,
                fragrance_family: "Curated Luxury Duo",
                bundle_items: ["Ashborne 50ml", "Velora 50ml"]
              } as Product);
              setIsFormOpen(true);
            }} 
            className="bg-[#D4AF37]/20 hover:bg-[#D4AF37] text-[#F5E6B8] hover:text-black border border-[#D4AF37]/50 px-5 py-3 text-xs uppercase tracking-widest font-semibold flex items-center gap-2 transition-all cursor-pointer rounded shadow-md"
          >
            <span>🎁</span> Add New Bundle
          </button>
          <button 
            onClick={() => {
              setEditingProduct(null);
              setIsFormOpen(true);
            }} 
            className="bg-gradient-to-r from-[#F5E6B8] via-[#D4AF37] to-[#C59B27] text-neutral-950 px-6 py-3 text-xs uppercase tracking-widest font-bold flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-[#D4AF37]/20 rounded"
          >
            <Plus size={16} /> Add New Fragrance
          </button>
        </div>
      </header>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {[
          { id: 'all', label: 'All Articles', count: productsList.length },
          { id: 'men', label: 'Men', count: productsList.filter(p => ((p.gender || '').toLowerCase() === 'men' || (p.gender || '').toLowerCase() === 'unisex') && !p.is_bundle && (p.gender || '').toLowerCase() !== 'bundle').length },
          { id: 'women', label: 'Women', count: productsList.filter(p => ((p.gender || '').toLowerCase() === 'women' || (p.gender || '').toLowerCase() === 'unisex') && !p.is_bundle && (p.gender || '').toLowerCase() !== 'bundle').length },
          { id: 'bundle', label: '🎁 Bundles & Sets', count: productsList.filter(p => (p.gender || '').toLowerCase() === 'bundle' || p.is_bundle === true).length },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setCategoryFilter(tab.id as any)}
            className={`px-4 py-2 rounded-lg text-xs font-mono uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
              categoryFilter === tab.id
                ? 'bg-gradient-to-r from-[#F5E6B8] to-[#D4AF37] text-neutral-950 font-bold shadow-md'
                : 'bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <span>{tab.label}</span>
            <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
              categoryFilter === tab.id ? 'bg-black/20 text-neutral-950' : 'bg-white/10 text-gray-400'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {notice && (
        <div className="mb-6 p-4 bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 rounded font-mono">
          <CheckCircle2 size={16} className="text-emerald-400" />
          {notice}
        </div>
      )}

      <div className="bg-[#121212] border border-white/10 rounded overflow-x-auto shadow-2xl">
        <table className="w-full text-left text-sm text-gray-300 min-w-[700px]">
          <thead className="bg-[#1a1a1a] text-[10px] uppercase tracking-widest text-gray-400 border-b border-white/10 font-mono">
            <tr>
              <th className="p-5 font-medium">Fragrance / Bundle</th>
              <th className="p-5 font-medium">Category / Family</th>
              <th className="p-5 font-medium">Price (PKR)</th>
              <th className="p-5 font-medium">Availability</th>
              <th className="p-5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-gray-500 font-mono text-xs uppercase tracking-widest">
                  Loading catalogue...
                </td>
              </tr>
            ) : productsList.filter(p => {
              if (categoryFilter === 'all') return true;
              const g = (p.gender || '').toLowerCase();
              const isBundle = g === 'bundle' || p.is_bundle === true;
              if (categoryFilter === 'bundle') return isBundle;
              if (categoryFilter === 'men') return (g === 'men' || g === 'unisex') && !isBundle;
              if (categoryFilter === 'women') return (g === 'women' || g === 'unisex') && !isBundle;
              return true;
            }).map(p => {
              const isBundle = (p.gender || '').toLowerCase() === 'bundle' || p.is_bundle === true;
              return (
              <tr key={p.id} className="hover:bg-white/[0.03] transition-colors">
                <td className="p-5">
                  <div className="flex items-center gap-3">
                    {p.image_url ? (
                      <img 
                        src={p.image_url} 
                        alt={p.name} 
                        className="w-10 h-10 object-cover rounded border border-white/10"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackApplied) return;
                          img.dataset.fallbackApplied = "1";
                          img.src = getFallbackProductImage(p);
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 bg-white/5 border border-white/10 rounded flex items-center justify-center font-serif text-[#D4AF37]">
                        AE
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-serif text-base text-white tracking-wide">{p.name}</p>
                        {isBundle && (
                          <span className="px-2 py-0.5 rounded bg-gradient-to-r from-[#F5E6B8] via-[#D4AF37] to-[#C59B27] text-neutral-950 text-[8px] font-mono font-bold uppercase tracking-wider">
                            🎁 BUNDLE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] uppercase font-mono text-gray-500">slug: {p.slug}</span>
                        {Array.isArray(p.bundle_items) && p.bundle_items.length > 0 && (
                          <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 bg-[#D4AF37]/20 border border-[#D4AF37]/30 text-[#F5E6B8] rounded font-semibold">
                            {p.bundle_items.length} flacons
                          </span>
                        )}
                        <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] rounded">
                          {1 + (p.additional_images?.length || 0)} photos
                        </span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="p-5">
                  <span className="text-xs uppercase tracking-wider text-slate-300 block">{p.fragrance_family}</span>
                  {isBundle ? (
                    <span className="text-[10px] uppercase font-mono text-[#D4AF37] font-bold">🎁 Bundle Set</span>
                  ) : (
                    <span className="text-[10px] uppercase font-mono text-[#F5E6B8]">{p.gender}</span>
                  )}
                </td>
                <td className="p-5 font-mono text-white">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-brand-gold">Rs. {p.price.toLocaleString()}</span>
                    {p.compare_at_price && p.compare_at_price > p.price && (
                      <span className="text-[10px] text-gray-500 line-through">Rs. {p.compare_at_price.toLocaleString()}</span>
                    )}
                  </div>
                </td>
                <td className="p-5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center bg-black/50 border border-white/10 rounded overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleUpdateStockQty(p.id, Math.max(0, (p.stock ?? (p.in_stock ? 25 : 0)) - 1))}
                        className="w-7 h-7 hover:bg-white/10 text-gray-300 hover:text-white flex items-center justify-center font-mono text-sm cursor-pointer transition-colors"
                        title="Reduce stock by 1"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={p.stock ?? (p.in_stock ? 25 : 0)}
                        onChange={(e) => handleUpdateStockQty(p.id, Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-12 text-center bg-transparent py-1 font-mono text-xs text-white focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        title="Inventory units"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateStockQty(p.id, (p.stock ?? (p.in_stock ? 25 : 0)) + 1)}
                        className="w-7 h-7 hover:bg-white/10 text-gray-300 hover:text-white flex items-center justify-center font-mono text-sm cursor-pointer transition-colors"
                        title="Increase stock by 1"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => toggleStock(p.id, p.in_stock && (p.stock === undefined || p.stock > 0))}
                      className={`px-2.5 py-1 text-[9px] uppercase tracking-widest border rounded transition-all font-mono cursor-pointer active:scale-95 ${
                        p.in_stock && (p.stock === undefined || p.stock > 0)
                          ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/40' 
                          : 'bg-red-950/40 text-red-300 border-red-500/30 hover:bg-red-900/40'
                      }`}
                      title="Click to toggle availability"
                    >
                      {p.in_stock && (p.stock === undefined || p.stock > 0) ? 'In Stock' : 'Out of Stock'}
                    </button>
                  </div>
                </td>
                <td className="p-5 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-2.5">
                    <Link
                      href={`/shop/${p.slug}`}
                      target="_blank"
                      className="text-gray-400 hover:text-brand-gold transition-colors inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-mono"
                    >
                      View
                    </Link>
                    <button 
                      onClick={() => handleEdit(p)}
                      className="text-gray-400 hover:text-blue-400 transition-colors inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-mono cursor-pointer"
                    >
                      <Edit2 size={12}/> Edit
                    </button>

                    {confirmDeleteId === p.id ? (
                      <div className="inline-flex items-center gap-1 bg-red-950/90 border border-red-500/70 p-1 rounded-lg shadow-lg">
                        <button 
                          onClick={() => executeDelete(p.id, p.name, p.slug)}
                          disabled={deletingId === p.id}
                          className="bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 rounded text-[9px] uppercase tracking-wider font-mono font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 size={11} /> Confirm Delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-gray-400 hover:text-white px-1.5 py-1 text-[10px] font-mono hover:bg-white/10 rounded transition-colors"
                          title="Cancel"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="text-gray-400 hover:text-red-400 transition-colors inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-mono cursor-pointer hover:bg-red-500/10 px-2 py-1 rounded"
                      >
                        <Trash2 size={12}/> Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )})}
          </tbody>
        </table>
      </div>
    </div>
  );
}
