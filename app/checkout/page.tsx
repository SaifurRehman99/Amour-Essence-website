"use client";
import { useState } from "react";
import { useCartStore } from "@/store/useCartStore";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShoppingBag, ShieldCheck, MessageCircle } from "lucide-react";
import { saveOrder } from "@/lib/storage/orders";

export default function CheckoutPage() {
  const { items, clearCart } = useCartStore();
  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const deliveryFee = subtotal > 5000 ? 0 : 250;

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    city: "Karachi",
    address: "",
    notes: ""
  });
  const [voucher, setVoucher] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; percent: number; ratio: number } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [orderComplete, setOrderComplete] = useState(false);
  const [orderId, setOrderId] = useState("");

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherError(null);
    const code = voucher.trim().toLowerCase();
    if (code === "amour25" || code === "sale25") {
      setAppliedVoucher({ code: code.toUpperCase(), percent: 25, ratio: 0.25 });
    } else if (code === "amour10") {
      setAppliedVoucher({ code: "AMOUR10", percent: 10, ratio: 0.10 });
    } else {
      setAppliedVoucher(null);
      setVoucherError("Invalid voucher code. Try 'AMOUR10' or 'AMOUR25'.");
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucher("");
    setVoucherError(null);
  };

  const discountAmount = appliedVoucher ? Math.round(subtotal * appliedVoucher.ratio) : 0;
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);

    if (!formData.name.trim() || !formData.phone.trim() || !formData.email.trim() || !formData.address.trim()) {
      setSubmitError("Please complete all required delivery fields before placing your order.");
      return;
    }

    setIsSubmitting(true);
    const generatedId = "AE-" + Math.floor(100000 + Math.random() * 900000);
    const productSummary = items.map(i => `${i.name}${i.size ? ` (${i.size})` : ''} x${i.quantity}`).join(', ');

    try {
      const result = await saveOrder({
        id: generatedId,
        customer: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        city: formData.city,
        address: formData.address.trim(),
        voucher: appliedVoucher ? appliedVoucher.code.toLowerCase() : "",
        items: items.map(i => ({
          id: i.id,
          slug: i.slug || '',
          name: i.name,
          quantity: i.quantity,
          price: i.price,
          size: i.size || '50ml',
          image: i.image_url || ''
        })),
        product: productSummary,
        amount: `Rs. ${total.toLocaleString()}`,
        rawAmount: total,
        status: 'Pending',
        estimatedDelivery: '3 to 5 business days',
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now()
      } as any);

      if (!result.success) {
        setSubmitError(result.error || "Unable to complete checkout. Please verify your details and try again.");
        setIsSubmitting(false);
        return;
      }

      setOrderId(result.order?.id || generatedId);
      setOrderComplete(true);
      clearCart();
    } catch (err: any) {
      setSubmitError(err?.message || "Unexpected checkout error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderComplete) {
    return (
      <div className="min-h-screen bg-[#FBF8F3] text-[#2E211C] pt-36 pb-20 flex items-center justify-center relative font-sans font-medium text-base selection:bg-[#2E211C] selection:text-[#FBF8F3]">
        <div className="max-w-md w-full mx-4 bg-[#E9DFD1]/80 border border-[#A07C52]/40 p-8 text-center rounded-2xl shadow-lg space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-50 pointer-events-none">
            <div className="w-8 h-8 border-t border-r border-[#A07C52]/60" />
          </div>
          <div className="w-16 h-16 rounded-2xl bg-[#FBF8F3] border border-[#A07C52]/40 flex items-center justify-center mx-auto text-[#A07C52]">
            <CheckCircle2 size={32} />
          </div>
          <div>
            <span className="text-sm font-sans tracking-[0.04em] text-[#2E211C] uppercase font-semibold block mb-1">Dispatch Confirmed</span>
            <h1 className="font-serif font-bold text-3xl text-[#2E211C] tracking-tight uppercase">Order Authenticated</h1>
            <p className="text-sm tracking-[0.03em] text-[#2E211C] uppercase mt-2 font-sans font-semibold">Reference: {orderId}</p>
          </div>

          {/* 3-5 DAYS DELIVERY NOTICE */}
          <div className="bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl p-4 text-left space-y-2">
            <div className="flex items-center justify-between gap-2 text-sm font-sans flex-wrap">
              <span className="text-[#2E211C] font-semibold uppercase tracking-[0.03em]">📦 Estimated Delivery:</span>
              <span className="text-[#FBF8F3] font-semibold bg-[#2E211C] px-2.5 py-0.5 rounded">3 to 5 Business Days</span>
            </div>
            <p className="text-base text-[#2E211C] leading-relaxed font-medium">
              An automated confirmation email has been dispatched to <span className="text-[#2E211C] font-sans font-semibold">{formData.email}</span> detailing your items, invoice, and tracking timeline.
            </p>
          </div>

          <p className="text-base text-[#2E211C] leading-relaxed font-medium">
            Thank you, {formData.name}. Your luxury perfume order is being carefully hand-packaged in our signature gift box. Our team will contact you at <span className="text-[#2E211C] font-sans font-semibold">{formData.phone}</span> prior to Cash on Delivery courier dispatch.
          </p>
          <div className="pt-4 border-t border-[#A07C52]/25 space-y-3">
            <Link
              href="/shop"
              className="inline-block w-full py-3.5 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] uppercase tracking-[0.04em] text-sm font-semibold rounded-xl transition-all"
            >
              Continue Exploring Boutique
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#FBF8F3] text-[#2E211C] pt-20 sm:pt-24 lg:pt-28 pb-16 sm:pb-20 relative font-sans font-medium text-base selection:bg-[#2E211C] selection:text-[#FBF8F3]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative z-10">
        <div className="mb-5 sm:mb-8">
          <Link href="/shop" className="inline-flex items-center gap-2 text-sm font-sans font-semibold uppercase tracking-[0.04em] text-[#2E211C] transition-colors">
            <ArrowLeft size={15} /> Return to Boutique
          </Link>
        </div>

        <div className="flex flex-col items-center text-center 2xl:flex-row 2xl:items-end 2xl:justify-between 2xl:text-left gap-4 mb-6 sm:mb-8 pb-4 border-b border-[#A07C52]/30">
          <div>
            <div className="inline-flex items-center justify-center 2xl:justify-start gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-[#A07C52]" />
              <span className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">Secure checkout</span>
            </div>
            <h1 className="font-serif font-bold text-2xl sm:text-3xl lg:text-4xl 2xl:text-5xl text-[#2E211C] tracking-tight uppercase">
              Checkout
            </h1>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16 sm:py-20 bg-[#E9DFD1]/65 border border-[#A07C52]/35 rounded-2xl p-6 sm:p-8 space-y-4">
            <ShoppingBag size={32} className="mx-auto text-[#A07C52]" />
            <p className="text-[#2E211C] text-base font-sans font-medium">Your fragrance bag is empty.</p>
            <Link href="/shop" className="inline-block text-sm font-sans uppercase tracking-[0.04em] text-[#FBF8F3] bg-[#2E211C] hover:bg-[#3F2E27] px-6 py-3 rounded-xl font-semibold">
              Select Perfumes
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 xl:gap-12 items-start">
            {/* Form */}
            <form onSubmit={handleSubmit} className="lg:col-span-7 xl:col-span-8 space-y-6 bg-[#E9DFD1]/65 p-4 sm:p-6 md:p-8 border border-[#A07C52]/35 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-[#A07C52]/25">
                <h2 className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold">Delivery Destination</h2>
                <span className="text-sm font-sans text-[#2E211C] uppercase font-semibold">COD Available</span>
              </div>

              <div className="space-y-4 text-base">
                <div>
                  <label className="block text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] mb-1.5">Recipient Full Name *</label>
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Tariq Khan"
                    className="w-full bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl px-4 py-3 text-[#2E211C] text-base font-medium focus:outline-none focus:border-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] mb-1.5">Phone Number (For Courier) *</label>
                    <input
                      required
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="0300 1234567"
                      className="w-full bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl px-4 py-3 text-[#2E211C] text-base font-medium focus:outline-none focus:border-[#2E211C] font-sans placeholder:text-[#2E211C] placeholder:opacity-100 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] mb-1.5 flex items-center justify-between gap-2">
                      <span>Email (Order Updates) *</span>
                      <span className="text-[#2E211C] text-sm font-semibold shrink-0">3-5 Days ETA</span>
                    </label>
                    <input
                      required
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="name@example.com"
                      className="w-full bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl px-4 py-3 text-[#2E211C] text-base font-medium focus:outline-none focus:border-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] mb-1.5">City *</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl px-4 py-3 text-[#2E211C] text-base font-medium focus:outline-none focus:border-[#2E211C] transition-colors"
                  >
                    <option value="Karachi">Karachi</option>
                    <option value="Lahore">Lahore</option>
                    <option value="Islamabad">Islamabad</option>
                    <option value="Rawalpindi">Rawalpindi</option>
                    <option value="Faisalabad">Faisalabad</option>
                    <option value="Peshawar">Peshawar</option>
                    <option value="Other">Other Cities</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-sans font-semibold text-[#2E211C] uppercase tracking-[0.03em] mb-1.5">Street Address & Landmark *</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="House / Apartment #, Street, Area..."
                    className="w-full bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl px-4 py-3 text-[#2E211C] text-base font-medium focus:outline-none focus:border-[#2E211C] resize-none placeholder:text-[#2E211C] placeholder:opacity-100 transition-colors"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#A07C52]/25">
                <div className="bg-[#FBF8F3] border border-[#A07C52]/35 p-4 rounded-xl text-base text-[#2E211C] flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#2E211C] block font-sans text-sm">Payment Protocol</span>
                    <span className="text-[#2E211C] font-medium text-base">Cash on Delivery (COD)</span>
                  </div>
                  <span className="text-[#2E211C] uppercase text-sm tracking-[0.03em] font-sans font-semibold border border-[#A07C52]/40 px-2.5 py-1 rounded-md bg-[#E9DFD1] shrink-0">Nationwide Free</span>
                </div>
              </div>

              {submitError && (
                <div className="p-3.5 rounded-xl bg-[#2E211C] border border-[#A07C52] text-[#FBF8F3] text-sm font-sans font-medium">
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] uppercase tracking-[0.04em] font-semibold text-sm rounded-xl transition-all shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Placing Order..." : `Place Order (Rs. ${total.toLocaleString()})`}
              </button>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-[#A07C52]/30"></div>
                <span className="flex-shrink mx-4 text-sm font-sans font-semibold uppercase tracking-[0.03em] text-[#2E211C]">Or Instant Order</span>
                <div className="flex-grow border-t border-[#A07C52]/30"></div>
              </div>

              <a
                href={`https://wa.me/923148197278?text=${encodeURIComponent(
                  `Hello Amour Essence, I would like to order: ${items.map(i => `${i.name} (${i.size}) x${i.quantity}`).join(', ')}. Net Total: Rs. ${total.toLocaleString()} via COD.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full border border-[#15803D] text-[#15803D] hover:bg-[#25D366] hover:text-[#FBF8F3] py-3.5 rounded-xl transition-all text-sm font-sans font-semibold uppercase tracking-[0.04em] cursor-pointer bg-[#FBF8F3]"
              >
                <MessageCircle size={16} /> Instant Order via WhatsApp
              </a>
            </form>

            {/* Order Summary */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-6">
              <div className="bg-[#E9DFD1]/70 p-4 sm:p-6 border border-[#A07C52]/35 rounded-2xl shadow-sm space-y-4">
                <h2 className="text-sm font-sans uppercase tracking-[0.04em] text-[#2E211C] font-semibold border-b border-[#A07C52]/25 pb-3">Order Valuation</h2>
                <div className="divide-y divide-[#A07C52]/20 text-base text-[#2E211C]">
                  {items.map((item) => (
                    <div key={`${item.id}-${item.size}`} className="py-3 flex justify-between items-center gap-3">
                      <div className="min-w-0">
                        <span className="text-[#2E211C] block font-sans font-bold text-base truncate">{item.name}</span>
                        <span className="text-[#2E211C] text-sm font-sans font-medium">{item.size} × {item.quantity}</span>
                      </div>
                      <span className="font-sans text-base font-semibold tabular-nums text-[#2E211C] whitespace-nowrap shrink-0">Rs. {(item.price * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                
                <div className="border-t border-[#A07C52]/25 pt-4 space-y-2 text-sm font-sans font-medium text-[#2E211C]">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="text-[#2E211C] font-semibold tabular-nums">Rs. {subtotal.toLocaleString()}</span>
                  </div>
                  {appliedVoucher && (
                    <div className="flex justify-between text-[#2E211C] font-semibold">
                      <span>Voucher ({appliedVoucher.percent}% Off):</span>
                      <span className="tabular-nums">- Rs. {discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery (PK):</span>
                    <span className="text-[#2E211C] font-semibold">{deliveryFee === 0 ? "Complimentary" : `Rs. ${deliveryFee}`}</span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#2E211C] pt-2 border-t border-[#A07C52]/20">
                    <span>Net Total:</span>
                    <span className="text-[#2E211C] font-bold text-lg tabular-nums">Rs. {total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Voucher Application */}
              <div className="bg-[#E9DFD1]/70 p-4 border border-[#A07C52]/35 rounded-2xl shadow-sm">
                <form onSubmit={handleApplyVoucher} className="flex flex-col min-[380px]:flex-row gap-2">
                  <input
                    type="text"
                    value={voucher}
                    onChange={(e) => {
                      setVoucher(e.target.value.toUpperCase());
                      if (voucherError) setVoucherError(null);
                    }}
                    placeholder="Voucher Code (AMOUR10)"
                    disabled={!!appliedVoucher}
                    className="flex-grow min-w-0 bg-[#FBF8F3] border border-[#A07C52]/35 rounded-xl px-4 py-2.5 text-[#2E211C] placeholder:text-[#2E211C] placeholder:opacity-100 text-base font-medium focus:outline-none focus:border-[#2E211C] font-sans transition-colors disabled:opacity-50"
                  />
                  {appliedVoucher ? (
                    <button
                      type="button"
                      onClick={handleRemoveVoucher}
                      className="px-4 py-2.5 bg-[#FBF8F3] hover:bg-[#2E211C] border border-[#A07C52]/40 text-[#2E211C] hover:text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.04em] rounded-xl transition-colors cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!voucher.trim()}
                      className="px-4 py-2.5 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] text-sm font-sans font-semibold uppercase tracking-[0.04em] rounded-xl transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      Apply
                    </button>
                  )}
                </form>
                {voucherError && (
                  <p className="text-sm font-sans text-[#2E211C] font-semibold mt-2">{voucherError}</p>
                )}
                {appliedVoucher && (
                  <p className="text-sm font-sans text-[#2E211C] font-semibold mt-2">
                    Voucher {appliedVoucher.code} ({appliedVoucher.percent}% Off) applied successfully.
                  </p>
                )}
              </div>

              <div className="p-4 border border-[#A07C52]/30 bg-[#E9DFD1]/50 rounded-xl text-base text-[#2E211C] flex items-center gap-3 font-medium">
                <ShieldCheck size={20} className="text-[#A07C52] flex-shrink-0" />
                <span>Pure perfume quality verified. Hand-poured bottles safely sealed in velvet gift packaging.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
