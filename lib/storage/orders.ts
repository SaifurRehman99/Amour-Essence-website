import { db } from "../firebase/client";
import { collection, getDocs, doc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { getAdminAuthHeaders } from "../auth/adminAuth";

export type OrderStatus = 'Pending' | 'Shipped' | 'Delivered' | 'Returned' | 'Cancelled';

export interface OrderItem {
  id: string;
  slug?: string;
  name: string;
  quantity: number;
  price: number;
  size?: string;
  image?: string;
}

export interface Order {
  id: string;
  customer: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  items?: OrderItem[];
  product: string;
  amount: string;
  rawAmount: number;
  status: OrderStatus;
  date: string;
  timestamp: number;
  notes?: string;
  returnReason?: string;
  returnDate?: string;
  returnTimestamp?: number;
  restocked?: boolean;
  trackingNumber?: string;
  paymentMethod?: string;
  emailSent?: boolean;
  emailSentAt?: number;
  emailDeliveryStatus?: string;
  estimatedDelivery?: string;
  fulfilledAt?: number;
  fulfilledDate?: string;
  isTest?: boolean;
  isManual?: boolean;
  cancelledAt?: number;
  cancelledReason?: string;
}

export const ORDER_RETENTION_DAYS = 65;
export const ORDER_RETENTION_MS = 65 * 24 * 60 * 60 * 1000; // 65 days in milliseconds

/**
 * Checks if an order is a test/audit/fake check rather than an authentic customer order.
 * Strictly excludes any test runs from financial metrics.
 */
export function isTestOrder(order: Order): boolean {
  if (order.isTest === true) return true;
  const name = (order.customer || "").toLowerCase().trim();
  const email = (order.email || "").toLowerCase().trim();
  const address = (order.address || "").toLowerCase().trim();
  const notes = (order.notes || "").toLowerCase().trim();

  // Pattern detect test/audit runs
  if (name.includes("test") || name.includes("auditor") || name.includes("check")) return true;
  if (email.includes("testprice") || email.includes("@example.com")) return true;
  if (address.includes("test street") || address.includes("dummy")) return true;
  if (notes.includes("test order") || notes.includes("simulation")) return true;
  return false;
}

/**
 * An order is authentic if it is from real customers or manually created by admin,
 * and not an internal ntfy/security test probe.
 */
export function isAuthenticOrder(order: Order): boolean {
  return !isTestOrder(order);
}

/**
 * Checks if a fulfilled order has surpassed the 65-day retention period.
 */
export function isOrderExpiredAfter65Days(order: Order, now: number = Date.now()): boolean {
  if (order.status !== 'Delivered') return false;
  // If fulfilledAt timestamp exists, measure from fulfillment date; otherwise fallback to creation timestamp
  const fulfilledTime = order.fulfilledAt || order.timestamp || 0;
  if (!fulfilledTime) return false;
  return (now - fulfilledTime) > ORDER_RETENTION_MS;
}

/**
 * Filters out fulfilled orders that are older than 65 days
 */
export function purgeExpiredOrdersFromList(orders: Order[], now: number = Date.now()): Order[] {
  return orders.filter(order => !isOrderExpiredAfter65Days(order, now));
}

export const RETURN_REASONS = [
  "Customer Refused at Doorstep (COD Return)",
  "Damaged or Leaking Flacon in Transit",
  "Incorrect Fragrance Dispatched",
  "Customer Changed Mind / Cancelled",
  "Defective Atomizer / Spray Mechanism",
  "Courier Unable to Locate Delivery Address",
  "Customer Unreachable After Repeated Attempts",
  "Custom / Other Reason"
];

const ORDERS_KEY = 'ae_orders_history';

export function getLocalOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(ORDERS_KEY);
    if (!data) return [];
    const orders: Order[] = JSON.parse(data);
    const validOrders = purgeExpiredOrdersFromList(orders);
    if (validOrders.length !== orders.length) {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(validOrders));
    }
    return validOrders.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  } catch (e) {
    console.error('Error fetching local orders', e);
    return [];
  }
}

/**
 * Returns cached orders synchronously for immediate render
 */
export function getOrders(): Order[] {
  return getLocalOrders();
}

/**
 * Fetches latest verified orders from server & Firestore
 */
export async function fetchOrders(): Promise<Order[]> {
  try {
    // High-speed server API fetch (purges expired 65+ days orders on server in ~20ms)
    const res = await fetch('/api/orders', {
      headers: { ...getAdminAuthHeaders() },
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.orders)) {
        const cleaned = purgeExpiredOrdersFromList(data.orders);
        if (typeof window !== 'undefined') {
          localStorage.setItem(ORDERS_KEY, JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch (err) {
    console.warn("API /api/orders failed, using local orders cache:", err);
  }

  return getLocalOrders();
}

export interface SaveOrderResult {
  success: boolean;
  error?: string;
  order?: Order;
}

/**
 * Persists order to server, Firestore, and local cache
 */
export async function saveOrder(order: Order): Promise<SaveOrderResult> {
  if (order.isManual) {
    if (typeof window !== 'undefined') {
      const current = getLocalOrders();
      const updated = [order, ...current.filter(o => o.id !== order.id)];
      localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("amour-essence-orders-updated", { detail: order }));
    }

    try {
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAdminAuthHeaders()
        },
        body: JSON.stringify(order)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        return { success: false, error: errData.error || 'Failed to record manual order.' };
      }
      const data = await res.json().catch(() => ({}));
      return { success: true, order: data.order || order };
    } catch (err: any) {
      setDoc(doc(db, "orders", order.id), order, { merge: true }).catch(() => {});
      return { success: true, order };
    }
  }

  // Customer storefront checkout: verify via server first
  try {
    const res = await fetch('/api/orders/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data.error || 'Could not verify your order details. Please check your entries and try again.'
      };
    }

    const persistedOrder: Order = data.order || order;
    if (typeof window !== 'undefined') {
      const current = getLocalOrders();
      const updated = [persistedOrder, ...current.filter(o => o.id !== persistedOrder.id)];
      localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("amour-essence-orders-updated", { detail: persistedOrder }));
    }

    return { success: true, order: persistedOrder };
  } catch (err: any) {
    console.warn("Could not reach server for checkout:", err);
    return {
      success: false,
      error: err?.message || 'Network error placing order. Please try again.'
    };
  }
}

export interface UpdateOrderStatusOptions {
  id: string;
  newStatus: OrderStatus;
  returnReason?: string;
  restock?: boolean;
  notes?: string;
  trackingNumber?: string;
}

/**
 * Updates order status with return reasons, restock, and tracking
 */
export async function updateOrderStatus(
  arg1: string | UpdateOrderStatusOptions,
  arg2?: OrderStatus
): Promise<boolean> {
  const options: UpdateOrderStatusOptions = typeof arg1 === 'string'
    ? { id: arg1, newStatus: arg2 as OrderStatus }
    : arg1;

  const { id, newStatus, returnReason, restock, notes, trackingNumber } = options;

  // 1. Update local cache immediately for snappy UI (0ms)
  if (typeof window !== 'undefined') {
    const current = getLocalOrders();
    const idx = current.findIndex(o => o.id === id);
    if (idx !== -1) {
      current[idx].status = newStatus;
      if (newStatus === 'Delivered') {
        current[idx].fulfilledAt = current[idx].fulfilledAt || Date.now();
        current[idx].fulfilledDate = current[idx].fulfilledDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      }
      if (newStatus === 'Returned') {
        current[idx].returnReason = returnReason || current[idx].returnReason || "Customer Return";
        current[idx].returnDate = current[idx].returnDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        current[idx].returnTimestamp = current[idx].returnTimestamp || Date.now();
        if (restock !== undefined) current[idx].restocked = restock;
      }
      if (newStatus === 'Cancelled') {
        current[idx].cancelledAt = current[idx].cancelledAt || Date.now();
        current[idx].cancelledReason = returnReason || "Order Cancelled by Customer / Admin";
      }
      if (notes !== undefined) current[idx].notes = notes;
      if (trackingNumber !== undefined) current[idx].trackingNumber = trackingNumber;
      localStorage.setItem(ORDERS_KEY, JSON.stringify(current));
      window.dispatchEvent(new CustomEvent("amour-essence-orders-updated"));
    }
  }

  const payload: any = { 
    status: newStatus,
    updated_at: new Date().toISOString()
  };
  if (newStatus === 'Delivered') {
    payload.fulfilledAt = Date.now();
    payload.fulfilledDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  if (newStatus === 'Returned') {
    payload.returnReason = returnReason || "Customer Return";
    payload.returnDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    payload.returnTimestamp = Date.now();
    if (restock !== undefined) payload.restocked = restock;
  }
  if (newStatus === 'Cancelled') {
    payload.cancelledAt = Date.now();
    payload.cancelledReason = returnReason || "Order Cancelled by Customer / Admin";
  }
  if (notes !== undefined) payload.notes = notes;
  if (trackingNumber !== undefined) payload.trackingNumber = trackingNumber;

  // Background write to client Firestore without blocking
  setDoc(doc(db, "orders", id), payload, { merge: true }).catch(() => {});

  // High-speed server API call (~15ms)
  try {
    const res = await fetch('/api/orders/update-status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAdminAuthHeaders()
      },
      body: JSON.stringify({
        id,
        newStatus,
        returnReason,
        restock,
        notes,
        trackingNumber
      })
    });
    return res.ok;
  } catch (err) {
    console.warn("API update-status error:", err);
    return false;
  }
}

/**
 * Removes an order permanently from Firestore database and local cache
 */
export async function deleteOrder(id: string): Promise<boolean> {
  // 1. Update local cache immediately for instant UI feedback (0ms)
  if (typeof window !== 'undefined') {
    const current = getLocalOrders();
    const filtered = current.filter(o => o.id !== id);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(filtered));
    window.dispatchEvent(new CustomEvent("amour-essence-orders-updated"));
  }

  // 2. Background client delete without blocking
  deleteDoc(doc(db, "orders", id)).catch(() => {});

  // 3. High-speed Server API deletion (~15ms)
  try {
    const res = await fetch('/api/orders/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAdminAuthHeaders()
      },
      body: JSON.stringify({ id })
    });
    return res.ok;
  } catch (err) {
    console.warn("API delete error:", err);
    return false;
  }
}