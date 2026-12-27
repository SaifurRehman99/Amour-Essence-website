"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { 
  Package, TrendingUp, AlertTriangle, Users, ShieldCheck, 
  LogOut, Settings, KeyRound, Mail, CheckCircle2, AlertCircle, X, ShieldAlert, ArrowLeft, Search,
  RefreshCw, RotateCcw, Truck, Check, MessageCircle, FileText, Trash2, ArrowUpRight, DollarSign, CornerDownLeft,
  Bell, Smartphone, Volume2, Copy, CheckCheck, ExternalLink, QrCode, Plus, Ban, Eye, Filter
} from "lucide-react";
import Link from "next/link";
import { ResponsiveContainer, LineChart, Line, Tooltip } from "recharts";
import { 
  getAdminSession, logoutAdmin, getStoredAdminConfig, 
  updateAdminSecuritySettings, getAuditLogs, getAdminAuthHeaders, AdminUser 
} from "@/lib/auth/adminAuth";
import { 
  fetchOrders, getOrders, updateOrderStatus as dbUpdateOrderStatus, 
  deleteOrder as dbDeleteOrder, saveOrder as dbSaveOrder, Order, OrderStatus, RETURN_REASONS,
  isTestOrder, isAuthenticOrder
} from "@/lib/storage/orders";
import { getProducts, Product, FALLBACK_PRODUCTS } from "@/lib/supabase/products";
import { calculatePricing } from "@/lib/utils/pricing";

// Custom Recharts Tooltip for 30-day net sales trend
const RevenueTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#18181b] border border-brand-gold/40 px-2.5 py-1.5 rounded shadow-xl text-left pointer-events-none z-50">
        <p className="text-[10px] font-mono text-slate-400">{data.shortDate}</p>
        <p className="text-xs font-mono font-bold text-brand-gold">
          Rs. {Number(data.revenue || 0).toLocaleString()} Net
        </p>
      </div>
    );
  }
  return null;
};

export default function AdminDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Security Modal State
  const [isSecurityOpen, setIsSecurityOpen] = useState(false);
  const [currentEmail, setCurrentEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRecoveryEmail, setNewRecoveryEmail] = useState("");
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [secMessage, setSecMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Interactive Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<OrderStatus | 'All'>('All');
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Edit / Return Modal State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('Pending');
  const [editReturnReason, setEditReturnReason] = useState<string>(RETURN_REASONS[0]);
  const [customReturnReason, setCustomReturnReason] = useState<string>("");
  const [editRestock, setEditRestock] = useState<boolean>(true);
  const [editNotes, setEditNotes] = useState<string>("");
  const [editTracking, setEditTracking] = useState<string>("");
  const [editCustomerEmail, setEditCustomerEmail] = useState<string>("");
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);
  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Push Notification Testing & Setup State
  const [isNotifyModalOpen, setIsNotifyModalOpen] = useState(false);
  const [isTestingNotify, setIsTestingNotify] = useState(false);
  const [notifyTestStatus, setNotifyTestStatus] = useState<string | null>(null);
  const [copiedTopic, setCopiedTopic] = useState(false);

  // Manual Order Creation Modal State
  const [isManualOrderOpen, setIsManualOrderOpen] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [manualForm, setManualForm] = useState({
    customer: "",
    phone: "",
    email: "",
    city: "Karachi",
    address: "",
    notes: "",
    productId: "",
    size: "50ml",
    quantity: 1,
    customPrice: "",
    status: "Pending" as OrderStatus,
    deliveryFee: "250"
  });

  // Accurate Revenue Accounting (Strictly Authentic Customer & Manual Website Orders Only)
  const authenticOrders = useMemo(() => {
    return orders.filter(o => isAuthenticOrder(o));
  }, [orders]);

  const testOrdersCount = useMemo(() => {
    return orders.filter(o => isTestOrder(o)).length;
  }, [orders]);

  const grossRevenue = useMemo(() => {
    return authenticOrders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.rawAmount || 0), 0);
  }, [authenticOrders]);

  const returnedRevenue = useMemo(() => {
    return authenticOrders
      .filter(o => o.status === 'Returned')
      .reduce((sum, o) => sum + (o.rawAmount || 0), 0);
  }, [authenticOrders]);

  const cancelledRevenue = useMemo(() => {
    return authenticOrders
      .filter(o => o.status === 'Cancelled')
      .reduce((sum, o) => sum + (o.rawAmount || 0), 0);
  }, [authenticOrders]);

  // Net Revenue: Strictly authentic realized revenue (Deducts returns and cancelled orders from sales)
  const netRevenue = useMemo(() => {
    return authenticOrders
      .filter(o => o.status !== 'Returned' && o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.rawAmount || 0), 0);
  }, [authenticOrders]);

  const totalCustomers = useMemo(() => {
    const unique = new Set(authenticOrders.map(o => o.phone || o.customer || o.email).filter(Boolean));
    return unique.size;
  }, [authenticOrders]);

  // 30-Day Net Sales Trend (Authentic customer orders only, excluding returned and cancelled)
  const dailyRevenueTrend = useMemo(() => {
    const days: { date: string; shortDate: string; revenue: number }[] = [];
    const now = new Date();
    const dailyTotals = new Map<string, number>();

    authenticOrders.forEach(order => {
      // Returned or cancelled orders are not counted in net daily revenue
      if (order.status === 'Returned' || order.status === 'Cancelled') return;
      const d = new Date(order.timestamp || Date.now());
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dailyTotals.set(key, (dailyTotals.get(key) || 0) + (order.rawAmount || 0));
    });

    for (let i = 29; i >= 0; i--) {
      const target = new Date();
      target.setDate(now.getDate() - i);
      const key = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
      const shortDate = target.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      days.push({
        date: key,
        shortDate,
        revenue: dailyTotals.get(key) || 0,
      });
    }
    return days;
  }, [authenticOrders]);

  const loadOrders = async () => {
    try {
      setIsRefreshing(true);
      const latest = await fetchOrders();
      setOrders(latest);
    } catch (e) {
      console.error("Failed to load orders from Firestore:", e);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const session = getAdminSession();
    if (!session.valid || !session.user) {
      router.push("/login");
      return;
    }

    // Verify token validity against server
    fetch("/api/admin/verify", {
      headers: getAdminAuthHeaders()
    }).then(res => {
      if (!res.ok) {
        logoutAdmin();
        router.push("/login");
      }
    }).catch(() => {});

    setCurrentUser(session.user);
    setNewRecoveryEmail(session.user.recoveryEmail);
    setAuditLogs(getAuditLogs());
    
    // Initial fast load from local cache
    setOrders(getOrders());
    // Live load from Firestore
    loadOrders();

    // Auto-poll every 12 seconds for incoming storefront orders
    const interval = setInterval(loadOrders, 12000);

    const handleOrdersUpdate = () => {
      loadOrders();
    };
    window.addEventListener("amour-essence-orders-updated", handleOrdersUpdate);

    setLoading(false);

    return () => {
      clearInterval(interval);
      window.removeEventListener("amour-essence-orders-updated", handleOrdersUpdate);
    };
  }, [router]);

  const handleLogout = () => {
    logoutAdmin();
    router.push("/login");
  };

  const handleUpdateSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    setSecMessage(null);

    const res = updateAdminSecuritySettings({
      currentEmail: currentEmail || undefined,
      email: newEmail || undefined,
      recoveryEmail: newRecoveryEmail,
      currentPassword: currentPass || undefined,
      newPassword: newPass || undefined
    });
    if (res.success) {
      setSecMessage({ type: 'success', text: 'Security parameters successfully updated!' });
      setCurrentPass("");
      setNewPass("");
      setCurrentEmail("");
      setNewEmail("");
      setAuditLogs(getAuditLogs());
      const conf = getStoredAdminConfig();
      if (currentUser) {
        setCurrentUser({ ...currentUser, recoveryEmail: conf.recoveryEmail });
      }
    } else {
      setSecMessage({ type: 'error', text: res.error || 'Failed to update security parameters.' });
    }
  };

  // Smooth Category Filter Navigation from Metric Cards
  const selectCategoryTab = (tab: OrderStatus | 'All') => {
    setActiveTab(tab);
    if (typeof document !== 'undefined') {
      const el = document.getElementById("customer-orders-ledger");
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  // Quick Fulfillment toggle for the main table row with instant optimistic feedback
  const quickFulfillOrder = async (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    
    let newStatus: OrderStatus = 'Pending';
    if (order.status === 'Pending') newStatus = 'Shipped';
    else if (order.status === 'Shipped') newStatus = 'Delivered';
    else return;

    // Instant optimistic update on screen
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    showToast(`Order ${orderId} marked as ${newStatus === 'Shipped' ? 'Dispatched' : 'Fulfilled (Delivered)'}!`);

    try {
      await dbUpdateOrderStatus(orderId, newStatus);
      await loadOrders();
    } catch (err: any) {
      console.error("Failed to update order status:", err);
      showToast(`Error updating order: ${err.message || 'Unknown error'}`);
    }
  };

  const openOrderManagementModal = (order: Order) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditReturnReason(order.returnReason || RETURN_REASONS[0]);
    setCustomReturnReason("");
    setEditRestock(order.restocked !== true);
    setEditNotes(order.notes || "");
    setEditTracking(order.trackingNumber || "");
    setEditCustomerEmail(order.email || "");
  };

  const handleResendConfirmationEmail = async () => {
    if (!selectedOrder) return;
    const targetEmail = editCustomerEmail.trim() || selectedOrder.email;
    if (!targetEmail || !targetEmail.includes("@")) {
      showToast("Please provide a valid email address to send the 3-5 days confirmation.");
      return;
    }
    setIsSendingEmail(true);
    try {
      const res = await fetch("/api/orders/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAdminAuthHeaders()
        },
        body: JSON.stringify({
          id: selectedOrder.id,
          email: targetEmail,
          order: { ...selectedOrder, email: targetEmail }
        })
      });
      const data = await res.json();
      if (data.success) {
        showToast(`3-5 Days Confirmation Email dispatched to ${targetEmail}!`);
        await loadOrders();
      } else {
        showToast(`Failed to send email: ${data.error || "Unknown error"}`);
      }
    } catch (err: any) {
      showToast(`Network error sending email: ${err.message}`);
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleSaveOrderStatus = async () => {
    if (!selectedOrder) return;
    setIsSavingStatus(true);
    
    const finalReason =
      editStatus === 'Cancelled'
        ? (customReturnReason.trim() || "Cancelled by customer request / unable to fulfill")
        : editReturnReason === "Custom / Other Reason" && customReturnReason.trim()
        ? customReturnReason.trim()
        : editReturnReason;

    await dbUpdateOrderStatus({
      id: selectedOrder.id,
      newStatus: editStatus,
      returnReason: (editStatus === 'Returned' || editStatus === 'Cancelled') ? finalReason : undefined,
      restock: (editStatus === 'Returned' || editStatus === 'Cancelled') ? editRestock : undefined,
      notes: editNotes,
      trackingNumber: editTracking
    });

    await loadOrders();
    setIsSavingStatus(false);
    setSelectedOrder(null);
    showToast(
      editStatus === 'Returned'
        ? `Order ${selectedOrder.id} marked as RETURNED. Revenue adjusted (-Rs. ${selectedOrder.rawAmount.toLocaleString()})!`
        : `Order ${selectedOrder.id} status updated to ${editStatus}!`
    );
  };

  // Cancels and completely removes an order from Firestore database and ledger instantly
  const executeDeleteOrder = async (orderId: string) => {
    // 1. Instant optimistic removal from UI (0ms)
    setOrders(prev => prev.filter(o => o.id !== orderId));
    setConfirmDeleteId(null);
    if (selectedOrder?.id === orderId) {
      setSelectedOrder(null);
    }
    showToast(`Order ${orderId} cancelled and deleted from database.`);

    // 2. High-speed backend deletion (~15ms)
    dbDeleteOrder(orderId).then(() => {
      loadOrders();
    }).catch(err => {
      console.error("Failed to delete order from database:", err);
    });
  };

  const handleCancelAndDeleteOrder = (orderId: string) => {
    if (confirmDeleteId === orderId) {
      executeDeleteOrder(orderId);
    } else {
      setConfirmDeleteId(orderId);
    }
  };

  const openManualOrderModal = () => {
    // Open immediately in 0ms!
    setIsManualOrderOpen(true);
    
    const prods = availableProducts.length > 0 ? availableProducts : FALLBACK_PRODUCTS;
    const first = prods[0] || FALLBACK_PRODUCTS[0];
    const defaultSalePrice = calculatePricing(first.price).discountedPrice;
    
    setManualForm({
      customer: "",
      phone: "",
      email: "",
      city: "Karachi",
      address: "",
      notes: "Manual order placed via admin console",
      productId: first.id,
      size: "50ml",
      quantity: 1,
      customPrice: String(defaultSalePrice),
      status: "Pending",
      deliveryFee: "250"
    });

    if (availableProducts.length === 0) {
      getProducts().then(fetched => {
        if (fetched && fetched.length > 0) setAvailableProducts(fetched);
      }).catch(() => {});
    }
  };

  const handleCreateManualOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.customer || !manualForm.phone || !manualForm.address) {
      showToast("Please enter customer name, phone number, and delivery address.");
      return;
    }

    const prods = availableProducts.length > 0 ? availableProducts : FALLBACK_PRODUCTS;
    const selectedProd = prods.find(p => p.id === manualForm.productId) || prods[0];
    const unitPrice = manualForm.customPrice && Number(manualForm.customPrice) > 0
      ? Number(manualForm.customPrice)
      : (selectedProd ? calculatePricing(selectedProd.price).discountedPrice : 2175);
    
    const qty = Math.max(1, Number(manualForm.quantity) || 1);
    const delivery = Number(manualForm.deliveryFee) || 0;
    const subtotal = unitPrice * qty;
    const totalAmount = subtotal + delivery;

    const generatedId = `AE-M${Math.floor(100000 + Math.random() * 900000)}`;

    const newOrder: Order = {
      id: generatedId,
      customer: manualForm.customer.trim(),
      phone: manualForm.phone.trim(),
      email: manualForm.email.trim() || `${manualForm.phone.replace(/[^0-9]/g, "")}@order.amouressence.com`,
      city: manualForm.city.trim(),
      address: manualForm.address.trim(),
      notes: manualForm.notes.trim(),
      status: manualForm.status,
      product: `${selectedProd?.name || 'Artisanal Fragrance'} (${manualForm.size}) x${qty}`,
      items: [
        {
          id: selectedProd?.id || `manual-item-${Date.now()}`,
          slug: selectedProd?.slug || '',
          name: selectedProd?.name || 'Artisanal Fragrance',
          quantity: qty,
          price: unitPrice,
          size: manualForm.size,
          image: selectedProd?.image_url || ''
        }
      ],
      amount: `Rs. ${totalAmount.toLocaleString()}`,
      rawAmount: totalAmount,
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      timestamp: Date.now(),
      isManual: true,
      isTest: false,
      estimatedDelivery: '3 to 5 business days'
    };

    // 1. Instant optimistic insertion in 0ms!
    setOrders(prev => [newOrder, ...prev]);
    setIsManualOrderOpen(false);
    showToast(`Manual order ${newOrder.id} successfully recorded!`);

    // 2. High-speed persistence in background (~15ms)
    dbSaveOrder(newOrder).then((res) => {
      if (!res.success && res.error) {
        showToast(res.error);
      }
      loadOrders();
    }).catch(err => {
      console.warn("Background order save issue:", err);
    });
  };

  const handleDeleteOrder = async (orderId: string) => {
    executeDeleteOrder(orderId);
  };

  const [ntfyTopic, setNtfyTopic] = useState("");
  useEffect(() => {
    fetch("/api/admin/notify-config", { headers: getAdminAuthHeaders() })
      .then(res => (res.ok ? res.json() : null))
      .then(data => setNtfyTopic(data?.topic || ""))
      .catch(() => {});
  }, []);

  const handleTestNotification = async () => {
    setIsTestingNotify(true);
    setNotifyTestStatus(null);
    try {
      const res = await fetch("/api/notify-test", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifyTestStatus("SUCCESS: Max-priority alert dispatched to your phone! If you did not hear a ring, check the 3 troubleshooting steps below.");
      } else {
        setNotifyTestStatus(`ERROR: ${data.error || 'Failed to dispatch test notification'}`);
      }
    } catch (err: any) {
      setNotifyTestStatus(`Network error: ${err.message}`);
    } finally {
      setIsTestingNotify(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const formatWhatsAppUrl = (phone: string, customerName: string, orderId: string) => {
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.startsWith('03')) {
      clean = '92' + clean.slice(1);
    } else if (clean.startsWith('3') && clean.length === 10) {
      clean = '92' + clean;
    }
    const text = encodeURIComponent(`Assalam o Alaikum ${customerName}, thank you for your order (${orderId}) at Amour Essence.`);
    return `https://wa.me/${clean}?text=${text}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center font-mono text-xs text-brand-gold">
        Verifying Security Credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] p-6 md:p-10 font-sans text-gray-200 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-lg shadow-2xl flex items-center gap-2.5 text-xs animate-in fade-in slide-in-from-bottom-3 duration-300">
          <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Telemetry & Security Header */}
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-6 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)] animate-pulse" />
            <h1 className="text-2xl tracking-widest text-white uppercase font-serif">Command Center</h1>
          </div>
          <p className="text-xs text-slate-400 font-mono tracking-wider flex items-center gap-2">
            AMOUR ESSENCE OS <span className="text-slate-600">•</span> 
            RESTRICTED TO: <span className="text-brand-gold font-semibold">{currentUser?.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadOrders}
            disabled={isRefreshing}
            className="bg-white/5 border border-white/10 hover:border-brand-gold/40 text-slate-300 hover:text-white px-3.5 py-2 text-xs uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer"
            title="Sync latest orders from Firestore"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin text-brand-gold" : "text-slate-400"} />
            <span>{isRefreshing ? "Syncing..." : "Sync Live"}</span>
          </button>

          <button
            onClick={openManualOrderModal}
            className="bg-brand-gold text-brand-black hover:bg-brand-gold-light px-3.5 py-2 text-xs uppercase font-mono tracking-widest font-semibold flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(212,175,55,0.3)] cursor-pointer"
            title="Create and record a manual customer order directly into the ledger"
          >
            <Plus size={14} className="stroke-[2.5]" />
            <span>New Order</span>
          </button>

          <Link 
            href="/" 
            className="bg-white/5 border border-white/10 hover:border-brand-gold/40 text-slate-300 hover:text-white px-3.5 py-2 text-xs uppercase tracking-widest flex items-center gap-2 transition-colors"
          >
            <ArrowLeft size={14} /> Boutique Store
          </Link>

          <button
            onClick={() => {
              setNotifyTestStatus(null);
              setIsNotifyModalOpen(true);
            }}
            className="bg-amber-500/10 border border-amber-500/30 hover:border-amber-400 text-amber-300 hover:text-white px-3.5 py-2 text-xs uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer"
            title="Configure & test phone push notifications for new orders"
          >
            <Bell size={13} className="text-amber-400 animate-pulse" />
            <span>Phone Alerts</span>
          </button>

          <button
            onClick={() => {
              setSecMessage(null);
              setAuditLogs(getAuditLogs());
              setIsSecurityOpen(true);
            }}
            className="bg-brand-gold/10 border border-brand-gold/30 hover:border-brand-gold text-brand-gold-light px-3.5 py-2 text-xs uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ShieldCheck size={14} className="text-brand-gold" /> Security & Recovery
          </button>

          <Link 
            href="/admin/products" 
            className="bg-white/5 border border-white/10 px-4 py-2 text-xs uppercase tracking-widest hover:bg-white/10 transition-colors flex items-center gap-2"
          >
            <Package size={14} /> Manage Inventory
          </Link>

          <button
            onClick={handleLogout}
            className="bg-red-950/30 border border-red-800/40 hover:bg-red-900/40 text-red-300 px-3.5 py-2 text-xs uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Sign out of Admin Session"
          >
            <LogOut size={14} /> Exit
          </button>
        </div>
      </header>

      {/* Security & Database Status Banner */}
      <div className="mb-8 p-4 bg-white/[0.02] border border-white/10 rounded-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
            <ShieldCheck size={18} />
          </div>
          <div>
            <div className="text-white font-medium flex items-center gap-2">
              <span>Cloud Firestore Order Ledger Connected</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30 font-mono">
                LIVE SYNC
              </span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Orders are captured centrally across all customer devices • Return management active
            </div>
          </div>
        </div>
        <div className="text-[11px] font-mono text-slate-500 bg-white/5 px-2.5 py-1 rounded">
          DATABASE: FIRESTORE ACTIVE
        </div>
      </div>

      {/* Metric Cards (Clickable Category Filters: In Queue, Dispatched, Delivered, Returns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-12">
        {/* Net Revenue Card */}
        <div 
          onClick={() => selectCategoryTab('All')}
          className={`bg-[#121212] border p-5 transition-all flex flex-col justify-between cursor-pointer rounded-sm ${
            activeTab === 'All' ? 'border-brand-gold ring-1 ring-brand-gold/40 shadow-[0_0_20px_rgba(212,175,55,0.15)]' : 'border-white/5 hover:border-brand-gold/40'
          }`}
          title="Click to view all authentic customer orders in ledger"
        >
          <div>
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs uppercase tracking-wider text-gray-400">Authentic Net Revenue</h3>
              </div>
              <TrendingUp size={16} className="text-emerald-400" />
            </div>
            <p className="text-2xl text-white font-serif">Rs. {netRevenue.toLocaleString()}</p>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[10px] font-mono flex-wrap gap-1">
              <span className="text-slate-400">Gross: <span className="text-white">Rs. {grossRevenue.toLocaleString()}</span></span>
              {returnedRevenue > 0 && (
                <span className="text-amber-400">Returns: -Rs. {returnedRevenue.toLocaleString()}</span>
              )}
            </div>
          </div>
          <div className="mt-2 text-[10px] font-mono text-slate-500">
            Click to view all orders &rarr;
          </div>
        </div>

        {/* In Queue Card - Click to view only In Queue orders */}
        <div 
          onClick={() => selectCategoryTab('Pending')}
          className={`bg-[#121212] border p-5 transition-all flex flex-col justify-between cursor-pointer rounded-sm ${
            activeTab === 'Pending' ? 'border-brand-gold ring-1 ring-brand-gold/40 shadow-[0_0_20px_rgba(212,175,55,0.15)] bg-brand-gold/[0.03]' : 'border-white/5 hover:border-brand-gold/40'
          }`}
          title="Click to view all orders In Queue with names and full details"
        >
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs uppercase tracking-wider text-gray-400">In Queue</h3>
              <Package size={16} className="text-brand-gold" />
            </div>
            <p className="text-3xl text-white font-serif">{orders.filter(o => o.status === 'Pending').length}</p>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono">
            <span className="text-brand-gold">
              {orders.filter(o => o.status === 'Pending').length > 0 ? "Awaiting courier" : "Queue clear"}
            </span>
            <span className="text-brand-gold-light underline">View In Queue &rarr;</span>
          </div>
        </div>

        {/* Dispatched Card - Click to view only Dispatched orders */}
        <div 
          onClick={() => selectCategoryTab('Shipped')}
          className={`bg-[#121212] border p-5 transition-all flex flex-col justify-between cursor-pointer rounded-sm ${
            activeTab === 'Shipped' ? 'border-indigo-400 ring-1 ring-indigo-400/40 shadow-[0_0_20px_rgba(99,102,241,0.15)] bg-indigo-500/[0.03]' : 'border-white/5 hover:border-indigo-400/40'
          }`}
          title="Click to view only Dispatched / In-Transit customer orders"
        >
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs uppercase tracking-wider text-gray-400">Dispatched</h3>
              <Truck size={16} className="text-indigo-400" />
            </div>
            <p className="text-3xl text-white font-serif">
              {orders.filter(o => o.status === 'Shipped').length}
            </p>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-indigo-300">
            <span>With Courier</span>
            <span className="underline">View Dispatched &rarr;</span>
          </div>
        </div>

        {/* Fulfilled / Delivered Card - Click to view only Delivered orders */}
        <div 
          onClick={() => selectCategoryTab('Delivered')}
          className={`bg-[#121212] border p-5 transition-all flex flex-col justify-between cursor-pointer rounded-sm ${
            activeTab === 'Delivered' ? 'border-emerald-400 ring-1 ring-emerald-400/40 shadow-[0_0_20px_rgba(52,211,153,0.15)] bg-emerald-500/[0.03]' : 'border-white/5 hover:border-emerald-400/40'
          }`}
          title="Click to view only Fulfilled & Delivered customer orders (65-day auto retention)"
        >
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs uppercase tracking-wider text-gray-400">Fulfilled</h3>
              <CheckCircle2 size={16} className="text-emerald-400" />
            </div>
            <p className="text-3xl text-white font-serif">
              {orders.filter(o => o.status === 'Delivered').length}
            </p>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-emerald-300">
            <span>Delivered (65d rule)</span>
            <span className="underline">View Fulfilled &rarr;</span>
          </div>
        </div>

        {/* Returns & Claims Card - Click to view only Returned orders */}
        <div 
          onClick={() => selectCategoryTab('Returned')}
          className={`bg-[#121212] border p-5 transition-all flex flex-col justify-between cursor-pointer rounded-sm ${
            activeTab === 'Returned' ? 'border-amber-400 ring-1 ring-amber-400/40 shadow-[0_0_20px_rgba(245,158,11,0.15)] bg-amber-500/[0.03]' : 'border-white/5 hover:border-amber-400/40'
          }`}
          title="Click to view only Returns & Claims"
        >
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs uppercase tracking-wider text-gray-400">Returns & Claims</h3>
              <CornerDownLeft size={16} className="text-amber-400" />
            </div>
            <p className="text-3xl text-amber-300 font-serif">
              {orders.filter(o => o.status === 'Returned').length}
            </p>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-mono">
            <span className="text-amber-400/80">
              {returnedRevenue > 0 ? `-Rs. ${returnedRevenue.toLocaleString()}` : "0 returns"}
            </span>
            <span className="text-amber-300 underline">View Returns &rarr;</span>
          </div>
        </div>
      </div>

      {/* Orders Ledger */}
      <div id="customer-orders-ledger" className="bg-[#121212] border border-white/5 p-6 md:p-8 scroll-mt-6">
        {activeTab !== 'All' && (
          <div className="mb-4 p-3 bg-brand-gold/10 border border-brand-gold/30 rounded flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-brand-gold font-mono">
              <Filter size={14} />
              <span>
                Filtering by: <span className="font-bold uppercase text-white bg-white/10 px-2 py-0.5 rounded">{activeTab === 'Pending' ? 'In Queue' : activeTab === 'Shipped' ? 'Dispatched' : activeTab === 'Delivered' ? 'Fulfilled (Delivered)' : activeTab === 'Returned' ? 'Returns & Claims' : activeTab}</span> ({orders.filter(o => o.status === activeTab).length} orders)
              </span>
            </div>
            <button
              onClick={() => setActiveTab('All')}
              className="text-xs font-mono text-slate-300 hover:text-white underline cursor-pointer"
            >
              Show All Orders &times;
            </button>
          </div>
        )}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-sm uppercase tracking-widest text-white font-serif">Customer Orders Ledger</h2>
            <p className="text-xs text-slate-400 font-light">
              Direct cloud-synced orders from the storefront. Click &quot;Manage / Edit&quot; to update status, process returns, or restock inventory.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="Search Order ID, Customer, Phone, City..."
                className="w-full bg-white/5 border border-white/10 rounded-md pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-gold/60 transition-colors"
              />
              {orderSearchQuery && (
                <button
                  type="button"
                  onClick={() => setOrderSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <span className="hidden sm:inline-flex text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 border border-emerald-500/20 rounded whitespace-nowrap items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              Cloud Sync
            </span>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex border-b border-white/10 mb-6 font-mono text-[11px] uppercase tracking-wider overflow-x-auto">
          {(['All', 'Pending', 'Shipped', 'Delivered', 'Returned', 'Cancelled'] as const).map(tab => {
            const count = tab === 'All' ? orders.length : orders.filter(o => o.status === tab).length;
            const isTabActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-3 px-4 transition-colors whitespace-nowrap flex items-center gap-2 ${
                  isTabActive 
                    ? tab === 'Returned' 
                      ? 'text-amber-400 border-b-2 border-amber-400 font-semibold' 
                      : 'text-brand-gold border-b-2 border-brand-gold font-semibold' 
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {tab === 'All' ? 'All Orders' : tab === 'Pending' ? 'In Queue' : tab === 'Shipped' ? 'Dispatched' : tab === 'Delivered' ? 'Fulfilled (65d)' : tab === 'Returned' ? 'Returned' : 'Cancelled'}
                <span className={`px-1.5 py-0.5 rounded text-[9px] ${
                  tab === 'Returned' && count > 0 
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold' 
                    : 'bg-white/5'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="text-[10px] uppercase text-gray-500 border-b border-white/10 font-mono tracking-wider">
              <tr>
                <th className="pb-3">Order ID / Date</th>
                <th className="pb-3">Customer & Contact</th>
                <th className="pb-3">Items Ordered</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Fulfillment / Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(() => {
                const filteredOrders = orders.filter(o => {
                  if (activeTab !== 'All' && o.status !== activeTab) return false;
                  if (!orderSearchQuery.trim()) return true;
                  const q = orderSearchQuery.toLowerCase().trim();
                  return (
                    o.id?.toLowerCase().includes(q) ||
                    o.customer?.toLowerCase().includes(q) ||
                    o.phone?.toLowerCase().includes(q) ||
                    o.city?.toLowerCase().includes(q) ||
                    o.product?.toLowerCase().includes(q)
                  );
                });

                if (filteredOrders.length === 0) {
                  return (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-xs text-slate-500 font-mono">
                        {orderSearchQuery.trim()
                          ? `No orders matching "${orderSearchQuery}" in this category.`
                          : "No orders found in this category yet. When customers place orders in the checkout, they appear here live."}
                      </td>
                    </tr>
                  );
                }

                return filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-4 font-mono text-xs text-slate-300">
                      <div className="font-semibold text-white">{order.id}</div>
                      <div className="text-[10px] text-slate-500 mt-1">{order.date}</div>
                      {order.trackingNumber && (
                        <div className="text-[10px] text-indigo-400 mt-0.5 flex items-center gap-1 font-mono">
                          <Truck size={10} /> {order.trackingNumber}
                        </div>
                      )}
                    </td>
                    <td className="py-4">
                      <div className="text-white font-medium text-xs flex items-center gap-2">
                        <span>{order.customer}</span>
                        {order.phone && (
                          <a
                            href={formatWhatsAppUrl(order.phone, order.customer, order.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:text-emerald-300 p-0.5 rounded hover:bg-emerald-500/10 transition-colors"
                            title="Chat with Customer on WhatsApp"
                          >
                            <MessageCircle size={13} />
                          </a>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{order.phone}</div>
                      {order.email && order.email.includes("@") && (
                        <div className="text-[10px] text-brand-gold/80 font-mono truncate max-w-[190px]" title={order.email}>
                          ✉ {order.email}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500 font-mono max-w-[200px] truncate" title={`${order.address}, ${order.city}`}>
                        {order.address}, {order.city}
                      </div>
                      {order.emailSent && (
                        <div className="text-[9px] text-emerald-400/90 font-mono mt-0.5 flex items-center gap-1">
                          ✓ 3-5 Day Email Sent
                        </div>
                      )}
                    </td>
                    <td className="py-4 text-[11px] text-slate-300 max-w-[220px] leading-relaxed">
                      {order.product}
                    </td>
                    <td className="py-4 font-mono text-xs font-semibold">
                      <span className={order.status === 'Returned' ? 'text-amber-400 line-through opacity-75' : 'text-brand-gold'}>
                        {order.amount}
                      </span>
                      {order.status === 'Returned' && (
                        <div className="text-[9px] text-amber-300 font-mono mt-0.5">
                          Refunded / Returned
                        </div>
                      )}
                    </td>
                    <td className="py-4">
                      <div className="space-y-1">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded border ${
                          order.status === 'Pending' 
                            ? 'text-brand-gold bg-brand-gold/10 border-brand-gold/30'
                            : order.status === 'Shipped'
                            ? 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30'
                            : order.status === 'Delivered'
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                            : order.status === 'Returned'
                            ? 'text-amber-300 bg-amber-500/15 border-amber-500/40 font-bold'
                            : 'text-rose-400 bg-rose-500/15 border-rose-500/30 font-semibold'
                        }`}>
                          {order.status === 'Returned' && <CornerDownLeft size={10} />}
                          {order.status === 'Cancelled' && <Ban size={10} />}
                          {order.status === 'Pending' ? 'In Queue' : order.status === 'Shipped' ? 'Dispatched' : order.status === 'Delivered' ? 'Fulfilled ✓' : order.status === 'Returned' ? 'Returned' : 'Cancelled'}
                        </span>

                        {isTestOrder(order) && (
                          <div className="text-[9px] text-amber-400/90 font-mono mt-0.5 flex items-center gap-1">
                            <span className="px-1.5 py-0.2 bg-amber-500/15 border border-amber-500/30 rounded text-[8px] uppercase">
                              Test Probe (Excluded from Revenue)
                            </span>
                          </div>
                        )}

                        {order.isManual && (
                          <div className="text-[9px] text-brand-gold/90 font-mono mt-0.5">
                            <span className="px-1.5 py-0.2 bg-brand-gold/10 border border-brand-gold/30 rounded text-[8px] uppercase">
                              Manual Order
                            </span>
                          </div>
                        )}

                        {order.status === 'Delivered' && (
                          <div className="text-[9px] text-slate-400 font-mono mt-0.5" title="Auto-purges 65 days after fulfillment">
                            {(() => {
                              const fulfillmentTime = order.fulfilledAt || order.timestamp || 0;
                              const daysElapsed = Math.floor((Date.now() - fulfillmentTime) / (1000 * 60 * 60 * 24));
                              const daysLeft = Math.max(0, 65 - daysElapsed);
                              return (
                                <span className="text-emerald-400/80">
                                  Purges in {daysLeft}d (65d rule)
                                </span>
                              );
                            })()}
                          </div>
                        )}
                        
                        {order.status === 'Returned' && order.returnReason && (
                          <div className="text-[10px] text-amber-400/90 font-mono max-w-[170px] truncate" title={order.returnReason}>
                            Reason: {order.returnReason}
                          </div>
                        )}
                        {order.status === 'Cancelled' && order.cancelledReason && (
                          <div className="text-[10px] text-rose-400/90 font-mono max-w-[170px] truncate" title={order.cancelledReason}>
                            Reason: {order.cancelledReason}
                          </div>
                        )}
                        {order.status === 'Returned' && order.restocked && (
                          <span className="inline-block text-[9px] text-emerald-400/90 bg-emerald-500/10 px-1 py-0.2 rounded border border-emerald-500/20">
                            Restocked ✓
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {order.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => quickFulfillOrder(order.id)}
                            className="text-[10px] uppercase font-mono tracking-wider text-brand-gold hover:text-brand-gold-light bg-brand-gold/15 hover:bg-brand-gold/25 px-2.5 py-1 rounded border border-brand-gold/40 transition-all cursor-pointer whitespace-nowrap font-semibold shadow-sm"
                            title="Dispatch this pending order to courier"
                          >
                            Dispatch →
                          </button>
                        )}
                        {order.status === 'Shipped' && (
                          <button
                            type="button"
                            onClick={() => quickFulfillOrder(order.id)}
                            className="text-[10px] uppercase font-mono tracking-wider text-emerald-400 hover:text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 rounded border border-emerald-500/40 transition-all cursor-pointer whitespace-nowrap font-semibold shadow-sm"
                            title="Mark as delivered and fulfilled (65-day auto retention)"
                          >
                            Delivered ✓
                          </button>
                        )}

                        {confirmDeleteId === order.id ? (
                          <div className="inline-flex items-center gap-1 animate-in fade-in duration-200">
                            <button
                              type="button"
                              onClick={() => executeDeleteOrder(order.id)}
                              className="text-[10px] uppercase font-mono tracking-wider text-white bg-rose-600 hover:bg-rose-700 px-2.5 py-1 rounded font-bold shadow-md animate-pulse cursor-pointer whitespace-nowrap"
                              title="Click to permanently delete this order now"
                            >
                              Confirm Delete?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[10px] text-slate-400 hover:text-white px-1.5 py-1 rounded hover:bg-white/10 cursor-pointer"
                              title="Cancel deletion"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCancelAndDeleteOrder(order.id)}
                            className="text-[10px] uppercase font-mono tracking-wider text-rose-400 hover:text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 px-2.5 py-1 rounded border border-rose-500/40 transition-all cursor-pointer whitespace-nowrap font-semibold shadow-sm"
                            title="Cancel and remove order completely from database"
                          >
                            Cancel & Delete ✕
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openOrderManagementModal(order)}
                          className="text-[10px] uppercase font-mono tracking-wider text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded border border-white/10 transition-all cursor-pointer whitespace-nowrap"
                        >
                          Manage / Return
                        </button>
                      </div>
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>
      </div>

      {/* ORDER MANAGEMENT & RETURN EDIT MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-brand-gold/30 max-w-xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto rounded-lg">
            <button
              onClick={() => setSelectedOrder(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            {/* Modal Header */}
            <div className="border-b border-white/10 pb-4 mb-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-brand-gold">Order Detail & Fulfillment</span>
                <span className="text-slate-600">•</span>
                <span className="text-[10px] font-mono text-slate-400">{selectedOrder.date}</span>
              </div>
              <h3 className="font-serif text-xl text-white tracking-wider flex items-center justify-between">
                <span>{selectedOrder.id}</span>
                <span className="font-mono text-brand-gold text-lg">{selectedOrder.amount}</span>
              </h3>
            </div>

            {/* Customer Information Section */}
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded mb-5 space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-white font-medium text-sm">{selectedOrder.customer}</div>
                  <div className="text-slate-400 font-mono mt-0.5">{selectedOrder.phone}</div>
                  {selectedOrder.email && selectedOrder.email !== selectedOrder.phone && (
                    <div className="text-brand-gold/90 font-mono text-[11px] mt-0.5">✉ {selectedOrder.email}</div>
                  )}
                </div>
                <a
                  href={formatWhatsAppUrl(selectedOrder.phone, selectedOrder.customer, selectedOrder.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded text-[11px] flex items-center gap-1.5 transition-colors font-mono"
                >
                  <MessageCircle size={13} className="text-emerald-400" />
                  <span>WhatsApp Contact</span>
                </a>
              </div>
              <div className="text-slate-400 pt-2 border-t border-white/5 font-mono text-[11px]">
                <span className="text-slate-500">Shipping Address: </span>
                <span className="text-slate-200">{selectedOrder.address}, {selectedOrder.city}</span>
              </div>
              <div className="text-slate-400 font-mono text-[11px]">
                <span className="text-slate-500">Items: </span>
                <span className="text-slate-200">{selectedOrder.product}</span>
              </div>
            </div>

            {/* Automated Customer Confirmation Email (3-5 Days ETA) */}
            <div className="bg-brand-gold/5 border border-brand-gold/25 p-4 rounded mb-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-[11px] font-mono uppercase tracking-wider text-brand-gold font-semibold">
                    Automated Confirmation Email (3-5 Days ETA)
                  </span>
                </div>
                {selectedOrder.emailSent ? (
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                    Dispatched ✓ {selectedOrder.emailDeliveryStatus ? `(${selectedOrder.emailDeliveryStatus})` : ''}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                    Pending / Not Dispatched
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                Each confirmed order receives an automated email detailing their flacons and explicitly confirming: <strong className="text-white underline">"Your order will arrive in 3-5 business days"</strong>.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <div className="relative flex-1 w-full">
                  <input
                    type="email"
                    value={editCustomerEmail}
                    onChange={(e) => setEditCustomerEmail(e.target.value)}
                    placeholder="Customer email for dispatch..."
                    className="w-full bg-black/60 border border-white/10 rounded px-3 py-2 text-xs text-white focus:border-brand-gold outline-none font-mono"
                  />
                </div>
                <button
                  type="button"
                  disabled={isSendingEmail}
                  onClick={handleResendConfirmationEmail}
                  className="w-full sm:w-auto px-3.5 py-2 bg-brand-gold/15 hover:bg-brand-gold/25 border border-brand-gold/40 text-brand-gold rounded text-xs font-mono uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isSendingEmail ? (
                    <>
                      <RefreshCw size={12} className="animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <span>✉ Resend 3-5 Day Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Status Editing Form */}
            <div className="space-y-5">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-slate-300 font-mono mb-2">
                  Fulfillment Status:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(['Pending', 'Shipped', 'Delivered', 'Returned', 'Cancelled'] as OrderStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditStatus(st)}
                      className={`p-2.5 rounded text-xs font-mono uppercase tracking-wider border transition-all text-center cursor-pointer ${
                        editStatus === st
                          ? st === 'Returned'
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                            : st === 'Delivered'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold shadow-[0_0_15px_rgba(52,211,153,0.2)]'
                            : st === 'Shipped'
                            ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200 font-bold shadow-[0_0_15px_rgba(99,102,241,0.2)]'
                            : 'bg-brand-gold/20 border-brand-gold text-brand-gold font-bold shadow-[0_0_15px_rgba(212,175,55,0.2)]'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {st === 'Pending' ? 'In Queue' : st === 'Shipped' ? 'Dispatched' : st}
                    </button>
                  ))}
                </div>
              </div>

              {/* SPECIFIC RETURN ORDER FEATURES & REVENUE ADJUSTMENT */}
              {editStatus === 'Returned' && (
                <div className="p-4 bg-amber-950/30 border border-amber-500/40 rounded space-y-4 animate-in fade-in duration-300">
                  <div className="flex items-start gap-2.5">
                    <CornerDownLeft size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                        Return Order Protocol & Revenue Adjustment
                      </h4>
                      <p className="text-[11px] text-amber-200/80 leading-relaxed mt-0.5">
                        Marking this order as Returned will automatically deduct <span className="font-mono font-bold text-amber-300">Rs. {selectedOrder.rawAmount.toLocaleString()}</span> from Net Realized Revenue.
                      </p>
                    </div>
                  </div>

                  {/* Return Reason Selector */}
                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300 mb-1.5">
                      Reason for Return:
                    </label>
                    <select
                      value={editReturnReason}
                      onChange={(e) => setEditReturnReason(e.target.value)}
                      className="w-full bg-[#18181b] border border-amber-500/30 rounded p-2 text-xs text-white focus:outline-none focus:border-amber-400 font-sans"
                    >
                      {RETURN_REASONS.map((r, i) => (
                        <option key={i} value={r} className="bg-[#18181b] text-white">
                          {r}
                        </option>
                      ))}
                    </select>

                    {editReturnReason === "Custom / Other Reason" && (
                      <input
                        type="text"
                        value={customReturnReason}
                        onChange={(e) => setCustomReturnReason(e.target.value)}
                        placeholder="Specify return reason details..."
                        className="w-full mt-2 bg-black/40 border border-white/10 rounded p-2 text-xs text-white focus:border-amber-400 outline-none"
                      />
                    )}
                  </div>

                  {/* Restock Inventory Toggle */}
                  <div className="pt-2 border-t border-amber-500/20">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editRestock}
                        onChange={(e) => setEditRestock(e.target.checked)}
                        className="w-4 h-4 rounded border-amber-400/40 text-amber-500 focus:ring-0 focus:ring-offset-0 bg-black/60 accent-amber-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-200 font-medium">
                        Automatically Restock Inventory (+quantity restored to product catalog)
                      </span>
                    </label>
                    {selectedOrder.restocked && (
                      <p className="text-[10px] text-emerald-400 mt-1 pl-6.5 font-mono">
                        Note: Items from this order were already restocked.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* SPECIFIC CANCELLED ORDER PROTOCOL */}
              {editStatus === 'Cancelled' && (
                <div className="p-4 bg-rose-950/30 border border-rose-500/40 rounded space-y-4 animate-in fade-in duration-300">
                  <div className="flex items-start gap-2.5">
                    <Ban size={18} className="text-rose-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                        Order Cancellation & Revenue Removal
                      </h4>
                      <p className="text-[11px] text-rose-200/80 leading-relaxed mt-0.5">
                        Marking this order as Cancelled will remove <span className="font-mono font-bold text-rose-300">Rs. {selectedOrder.rawAmount.toLocaleString()}</span> from Net Realized Revenue and restock allocated perfume flacons back into available inventory.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300 mb-1.5">
                      Cancellation Reason:
                    </label>
                    <input
                      type="text"
                      value={customReturnReason || "Cancelled by customer request / unable to fulfill"}
                      onChange={(e) => setCustomReturnReason(e.target.value)}
                      placeholder="e.g. Customer cancelled before dispatch, duplicate order, etc."
                      className="w-full bg-[#18181b] border border-rose-500/30 rounded p-2 text-xs text-white focus:outline-none focus:border-rose-400 font-sans"
                    />
                  </div>

                  <div className="pt-2 border-t border-rose-500/20">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editRestock}
                        onChange={(e) => setEditRestock(e.target.checked)}
                        className="w-4 h-4 rounded border-rose-400/40 text-rose-500 focus:ring-0 focus:ring-offset-0 bg-black/60 accent-rose-500 cursor-pointer"
                      />
                      <span className="text-xs text-slate-200 font-medium">
                        Restock Inventory (+quantities restored to inventory catalog)
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Courier Tracking Number */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                  Courier Tracking Reference (Optional):
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={editTracking}
                    onChange={(e) => setEditTracking(e.target.value)}
                    placeholder="e.g. Leopard, Call Courier, PostEx, Trax tracking #"
                    className="w-full bg-white/5 border border-white/10 rounded p-2.5 pl-9 text-xs text-white focus:border-brand-gold outline-none font-mono"
                  />
                  <Truck size={14} className="absolute left-3 top-3 text-slate-500" />
                </div>
              </div>

              {/* Admin Internal Notes */}
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                  Admin Internal Notes:
                </label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Record customer preferences, dispatch instructions, or return inspection details..."
                  rows={2}
                  className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-xs text-white focus:border-brand-gold outline-none resize-none font-sans"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleDeleteOrder(selectedOrder.id)}
                  className="text-red-400 hover:text-red-300 text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 p-2 rounded hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 size={13} /> Cancel & Delete from Database
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded text-xs uppercase font-mono tracking-wider transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingStatus}
                    onClick={handleSaveOrderStatus}
                    className="px-5 py-2.5 bg-brand-gold hover:bg-brand-gold-light text-brand-black font-semibold rounded text-xs uppercase font-mono tracking-wider transition-all disabled:opacity-50 flex items-center gap-2 shadow-[0_0_15px_rgba(212,175,55,0.3)] cursor-pointer"
                  >
                    {isSavingStatus ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <Check size={14} /> Update Order & Revenue
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* SECURITY & RECOVERY MODAL */}
      {isSecurityOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-brand-gold/30 max-w-lg w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsSecurityOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <div className="w-10 h-10 rounded-full bg-brand-gold/10 border border-brand-gold/30 flex items-center justify-center text-brand-gold">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="font-serif text-lg text-white uppercase tracking-wider">Security & Recovery Management</h3>
                <p className="text-[11px] text-slate-400">Exclusive access controls for Amour Essence owner.</p>
              </div>
            </div>

            {secMessage && (
              <div className={`mb-5 p-3 rounded text-xs flex items-center gap-2 ${
                secMessage.type === 'success' ? 'bg-emerald-950/60 border border-emerald-500/30 text-emerald-300' : 'bg-red-950/60 border border-red-500/30 text-red-300'
              }`}>
                {secMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{secMessage.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdateSecurity} className="space-y-4 mb-6">
              <div className="space-y-4">
                <span className="text-[10px] uppercase font-mono tracking-widest text-brand-gold block mb-1">
                  Change Credentials & Security
                </span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-widest text-slate-400 mb-1">
                      Current Email
                    </label>
                    <input
                      type="email"
                      value={currentEmail}
                      onChange={(e) => setCurrentEmail(e.target.value)}
                      placeholder="Required to change email"
                      className="w-full bg-white/5 border border-white/10 p-2.5 text-white text-xs focus:border-brand-gold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-widest text-slate-400 mb-1">
                      New Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="Enter new email address"
                      className="w-full bg-white/5 border border-white/10 p-2.5 text-white text-xs focus:border-brand-gold outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-widest text-slate-400 mb-1">
                      Current Password *
                    </label>
                    <input
                      type="password"
                      value={currentPass}
                      onChange={(e) => setCurrentPass(e.target.value)}
                      placeholder="Required to save changes"
                      required
                      className="w-full bg-white/5 border border-white/10 p-2.5 text-white text-xs focus:border-brand-gold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-widest text-slate-400 mb-1">
                      New Password (Optional)
                    </label>
                    <input
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full bg-white/5 border border-white/10 p-2.5 text-white text-xs focus:border-brand-gold outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/5 mt-4">
                <label className="block text-[11px] uppercase tracking-widest text-slate-400 mb-1.5">
                  Recovery Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={newRecoveryEmail}
                    onChange={(e) => setNewRecoveryEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 p-2.5 pl-9 text-white text-xs focus:border-brand-gold outline-none"
                    required
                  />
                  <Mail size={14} className="absolute left-3 top-3 text-slate-500" />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  If password is forgotten, the 6-digit recovery code will be dispatched strictly here.
                </p>
              </div>

              <button
                type="submit"
                className="w-full mt-2 bg-brand-gold text-brand-black py-2.5 uppercase text-xs tracking-widest font-semibold hover:bg-brand-gold-light transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound size={14} /> Save Security Parameters
              </button>
            </form>

            {/* Audit Trail */}
            <div className="pt-4 border-t border-white/10">
              <h4 className="text-[10px] uppercase font-mono tracking-widest text-slate-400 mb-2">
                Recent Security Audit Logs
              </h4>
              <div className="space-y-1.5 max-h-32 overflow-y-auto font-mono text-[10px]">
                {auditLogs.length === 0 ? (
                  <div className="text-slate-600">No logs recorded yet.</div>
                ) : (
                  auditLogs.slice(0, 5).map((log) => (
                    <div key={log.id} className="p-1.5 bg-black/40 rounded flex justify-between items-center text-slate-300">
                      <span className="text-brand-gold">{log.event}</span>
                      <span className="text-slate-500 text-[9px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Push Notification Setup & Testing Modal */}
      {isNotifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#141416] border border-amber-500/30 w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto shadow-2xl">
            <button
              onClick={() => setIsNotifyModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Bell size={20} />
              </div>
              <div>
                <h3 className="text-lg font-serif text-white tracking-wider">Mobile Push Notifications (ntfy)</h3>
                <p className="text-xs text-slate-400 font-mono">Real-time audible order alerts on your phone</p>
              </div>
            </div>

            {/* Topic Status Card */}
            <div className="mt-4 p-3.5 bg-black/40 border border-white/10 rounded flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <span className="text-[10px] uppercase font-mono tracking-widest text-slate-500 block">Active Topic</span>
                <span className="text-xs font-mono font-semibold text-amber-300">{ntfyTopic || "add NTFY_TOPIC in Secrets"}</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(ntfyTopic);
                    setCopiedTopic(true);
                    setTimeout(() => setCopiedTopic(false), 2000);
                  }}
                  className="flex-1 sm:flex-initial px-3 py-1.5 bg-white/5 border border-white/10 hover:border-amber-400/40 text-slate-300 hover:text-white text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedTopic ? <CheckCheck size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  <span>{copiedTopic ? "Copied" : "Copy Topic"}</span>
                </button>
                <a
                  href={`https://ntfy.sh/${ntfyTopic}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 hover:border-amber-400 text-amber-300 hover:text-white text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ExternalLink size={13} />
                  <span>Web Feed</span>
                </a>
              </div>
            </div>

            {/* Quick Connection Guide & QR Code */}
            <div className="mt-4 p-4 bg-white/[0.03] border border-brand-gold/30 rounded">
              <h4 className="text-xs font-semibold text-brand-gold-light uppercase tracking-wider flex items-center gap-2 mb-3">
                <QrCode size={15} className="text-brand-gold" /> Connect Your ntfy App in 10 Seconds
              </h4>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                {/* QR Code Container */}
                <div className="p-2 bg-white rounded-md shrink-0 shadow-lg text-center">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=4&data=https://ntfy.sh/${ntfyTopic}`}
                    alt="Scan to subscribe to Amour Essence orders on ntfy" 
                    className="w-32 h-32 object-contain"
                  />
                  <span className="block text-[9px] text-slate-800 font-mono mt-1 font-bold">SCAN WITH CAMERA</span>
                </div>

                {/* 2 Easy Methods */}
                <div className="space-y-2.5 text-xs flex-1">
                  <div className="p-2.5 bg-black/40 border border-white/5 rounded">
                    <span className="text-brand-gold font-bold text-[11px] block mb-0.5">Method 1 (Instant): Scan QR Code</span>
                    <p className="text-slate-300 text-[11px]">
                      Open your phone's camera, point it at the QR code on the left, tap the link, and choose <strong>"Subscribe in app"</strong>.
                    </p>
                  </div>

                  <div className="p-2.5 bg-black/40 border border-white/5 rounded">
                    <span className="text-amber-300 font-bold text-[11px] block mb-0.5">Method 2 (Inside ntfy app):</span>
                    <ol className="list-decimal list-inside text-slate-300 text-[11px] space-y-1">
                      <li>Open the <strong>ntfy</strong> app on your mobile phone.</li>
                      <li>Tap the <strong>+ (Plus)</strong> button (bottom or top right).</li>
                      <li>In Topic Name, type or paste: <code className="text-brand-gold bg-black/60 px-1 py-0.5 rounded font-mono select-all">{ntfyTopic || "add NTFY_TOPIC in Secrets"}</code></li>
                      <li>Tap <strong>Subscribe</strong>.</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>

            {/* Test Trigger Button */}
            <div className="mt-4 p-4 bg-amber-500/5 border border-amber-500/20 rounded">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Volume2 size={14} className="text-amber-400" /> Test Phone Alert Right Now
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Sends an immediate MAX-PRIORITY (Priority 5) push alert to your phone.
                  </p>
                </div>
                <button
                  onClick={handleTestNotification}
                  disabled={isTestingNotify}
                  className="w-full sm:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {isTestingNotify ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      <span>Sending Alert...</span>
                    </>
                  ) : (
                    <>
                      <Bell size={13} />
                      <span>Ring My Phone Now</span>
                    </>
                  )}
                </button>
              </div>

              {notifyTestStatus && (
                <div className={`mt-3 p-2.5 text-xs rounded border ${
                  notifyTestStatus.startsWith('SUCCESS') 
                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300' 
                    : 'bg-red-950/40 border-red-500/30 text-red-300'
                }`}>
                  {notifyTestStatus}
                </div>
              )}
            </div>

            {/* The 3 Phone Setup Steps */}
            <div className="mt-6 space-y-4">
              <h4 className="text-xs uppercase font-mono tracking-widest text-slate-300 border-b border-white/10 pb-2 flex items-center gap-2">
                <Smartphone size={14} className="text-brand-gold" />
                Why ntfy receives orders but doesn't ring/pop up? (Do this on your phone)
              </h4>

              <div className="space-y-3 text-xs">
                {/* Step 1 */}
                <div className="p-3 bg-white/[0.02] border border-white/10 rounded">
                  <div className="flex items-center gap-2 font-semibold text-amber-300 mb-1">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[11px]">1</span>
                    <span>Fix Android Battery Optimization (Most Important)</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed pl-7">
                    Android puts background apps to sleep when the screen is locked. This delays or silences alerts until you open the app.
                  </p>
                  <div className="mt-2 ml-7 p-2 bg-black/40 border border-white/5 font-mono text-[10px] text-slate-300 rounded">
                    Settings &rarr; Apps &rarr; ntfy &rarr; Battery &rarr; Select <span className="text-emerald-400 font-bold">"Unrestricted"</span> (or turn off "Battery Optimization").
                    <br />
                    <span className="text-slate-400">*On Xiaomi/Redmi/Poco/Oppo/Vivo: Also turn ON <strong>"Autostart"</strong> and lock ntfy in Recent Apps.</span>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="p-3 bg-white/[0.02] border border-white/10 rounded">
                  <div className="flex items-center gap-2 font-semibold text-amber-300 mb-1">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[11px]">2</span>
                    <span>Turn ON "Instant Delivery" (WebSocket) in ntfy App</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed pl-7">
                    Google Play's default notification service can lag when your phone is idle. Turning on direct WebSockets gives instant sub-second alerts.
                  </p>
                  <div className="mt-2 ml-7 p-2 bg-black/40 border border-white/5 font-mono text-[10px] text-slate-300 rounded">
                    Open ntfy App &rarr; tap <strong>3 dots (top right)</strong> &rarr; <strong>Settings</strong> &rarr; <strong>Connection protocol</strong> &rarr; select <span className="text-emerald-400 font-bold">"Instant delivery (WebSockets)"</span>.
                    <br />
                    Enable <strong>"Show persistent notification"</strong> so Android keeps the connection alive 24/7.
                  </div>
                </div>

                {/* Step 3 */}
                <div className="p-3 bg-white/[0.02] border border-white/10 rounded">
                  <div className="flex items-center gap-2 font-semibold text-amber-300 mb-1">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[11px]">3</span>
                    <span>Enable "Pop on Screen" & Sound in Notification Channel</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed pl-7">
                    Ensure the ntfy notification channel isn't set to "Silent" and has banner popups enabled.
                  </p>
                  <div className="mt-2 ml-7 p-2 bg-black/40 border border-white/5 font-mono text-[10px] text-slate-300 rounded">
                    Long-press ntfy app icon on your home screen &rarr; tap <strong>(i) App Info</strong> &rarr; <strong>Notifications</strong>.
                    <br />
                    Tap <strong>Notification categories</strong> &rarr; select <strong>{ntfyTopic || "add NTFY_TOPIC in Secrets"}</strong> (or Default).
                    <br />
                    Set to <span className="text-emerald-400 font-bold">"Alert"</span> (not Silent) &rarr; turn ON <span className="text-emerald-400 font-bold">"Pop on screen" / "Show as pop-up"</span> &rarr; select a loud ringtone and vibration!
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
              <button
                onClick={() => setIsNotifyModalOpen(false)}
                className="px-4 py-2 bg-white/10 hover:bg-white/15 text-white text-xs uppercase tracking-widest transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL ORDER CREATION MODAL */}
      {isManualOrderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#121212] border border-brand-gold/40 w-full max-w-2xl p-6 sm:p-8 rounded-lg shadow-2xl relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setIsManualOrderOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            <div className="border-b border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-brand-gold animate-pulse" />
                <span className="text-[10px] font-mono uppercase tracking-widest text-brand-gold">Direct Ledger Entry</span>
              </div>
              <h3 className="font-serif text-xl text-white tracking-wide">
                Create Authentic Order Manually
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Manually record phone, WhatsApp, or concierge customer orders into the database ledger with authentic revenue accounting.
              </p>
            </div>

            <form onSubmit={handleCreateManualOrder} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                    Customer Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualForm.customer}
                    onChange={(e) => setManualForm({ ...manualForm, customer: e.target.value })}
                    placeholder="e.g. Ayesha Malik"
                    className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-white focus:border-brand-gold outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualForm.phone}
                    onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })}
                    placeholder="03XXXXXXXXX"
                    className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-white font-mono focus:border-brand-gold outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={manualForm.email}
                    onChange={(e) => setManualForm({ ...manualForm, email: e.target.value })}
                    placeholder="customer@example.com"
                    className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-white font-mono focus:border-brand-gold outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                    Destination City *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualForm.city}
                    onChange={(e) => setManualForm({ ...manualForm, city: e.target.value })}
                    placeholder="Karachi, Lahore, Islamabad, etc."
                    className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-white focus:border-brand-gold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                  Complete Shipping Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={manualForm.address}
                  onChange={(e) => setManualForm({ ...manualForm, address: e.target.value })}
                  placeholder="House / Flat #, Street, Sector, Area landmark..."
                  className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-white focus:border-brand-gold outline-none resize-none font-sans"
                />
              </div>

              {/* Fragrance Selection & Pricing */}
              <div className="p-4 bg-white/[0.02] border border-white/10 rounded space-y-3">
                <div className="text-[11px] font-mono uppercase text-brand-gold font-semibold tracking-wider">
                  Fragrance Selection & Pricing
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Perfume Flacon
                    </label>
                    <select
                      value={manualForm.productId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const prod = availableProducts.find(p => p.id === selectedId);
                        const isB = prod?.is_bundle || prod?.gender === 'bundle';
                        const autoPrice = prod ? calculatePricing(prod.price).discountedPrice : 2175;
                        setManualForm({ 
                          ...manualForm, 
                          productId: selectedId,
                          size: isB ? "Curated Bundle Set" : "50ml",
                          customPrice: String(autoPrice)
                        });
                      }}
                      className="w-full bg-[#18181b] border border-white/15 rounded p-2.5 text-white focus:border-brand-gold outline-none"
                    >
                      {availableProducts.map(p => {
                        const isB = p.is_bundle || p.gender === 'bundle';
                        return (
                          <option key={p.id} value={p.id}>
                            {isB ? `🎁 [BUNDLE] ${p.name}` : p.name} ({p.fragrance_family || 'Extrait de Parfum'})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Bottle Size / Format
                    </label>
                    <select
                      value={manualForm.size}
                      onChange={(e) => setManualForm({ ...manualForm, size: e.target.value })}
                      className="w-full bg-[#18181b] border border-white/15 rounded p-2.5 text-white focus:border-brand-gold outline-none"
                    >
                      <option value="50ml">50ml Extrait</option>
                      <option value="Curated Bundle Set">🎁 Curated Bundle Set</option>
                      <option value="100ml">100ml Flacon</option>
                      <option value="Sample 5ml">Sample 5ml</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Unit Price (Rs.)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={manualForm.customPrice}
                      onChange={(e) => setManualForm({ ...manualForm, customPrice: e.target.value })}
                      className="w-full bg-[#18181b] border border-white/15 rounded p-2 text-white font-mono focus:border-brand-gold outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={manualForm.quantity}
                      onChange={(e) => setManualForm({ ...manualForm, quantity: Math.max(1, Number(e.target.value)) })}
                      className="w-full bg-[#18181b] border border-white/15 rounded p-2 text-white font-mono focus:border-brand-gold outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                      Delivery / Shipping (Rs.)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={manualForm.deliveryFee}
                      onChange={(e) => setManualForm({ ...manualForm, deliveryFee: e.target.value })}
                      className="w-full bg-[#18181b] border border-white/15 rounded p-2 text-white font-mono focus:border-brand-gold outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/5 flex items-center justify-between font-mono text-xs">
                  <span className="text-slate-400">Total Order Net:</span>
                  <span className="text-brand-gold font-bold text-sm">
                    Rs. {(
                      (Number(manualForm.customPrice || 0) * (manualForm.quantity || 1)) +
                      Number(manualForm.deliveryFee || 0)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                    Initial Fulfillment Stage
                  </label>
                  <select
                    value={manualForm.status}
                    onChange={(e) => setManualForm({ ...manualForm, status: e.target.value as OrderStatus })}
                    className="w-full bg-[#18181b] border border-white/15 rounded p-2.5 text-white focus:border-brand-gold outline-none"
                  >
                    <option value="Pending">In Queue (Pending dispatch)</option>
                    <option value="Shipped">Dispatched (With Courier)</option>
                    <option value="Delivered">Delivered / Fulfilled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-300 mb-1">
                    Special Instructions / Notes
                  </label>
                  <input
                    type="text"
                    value={manualForm.notes}
                    onChange={(e) => setManualForm({ ...manualForm, notes: e.target.value })}
                    placeholder="e.g. Call before delivery, gift wrap..."
                    className="w-full bg-white/5 border border-white/10 rounded p-2.5 text-white focus:border-brand-gold outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsManualOrderOpen(false)}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded text-xs uppercase font-mono tracking-wider transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSaving}
                  className="px-5 py-2.5 bg-brand-gold hover:bg-brand-gold-light text-brand-black font-semibold rounded text-xs uppercase font-mono tracking-wider transition-all disabled:opacity-50 flex items-center gap-2 shadow-[0_0_15px_rgba(212,175,55,0.3)] cursor-pointer"
                >
                  {manualSaving ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" /> Recording Order...
                    </>
                  ) : (
                    <>
                      <Plus size={14} className="stroke-[2.5]" /> Add to Customer Ledger
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
