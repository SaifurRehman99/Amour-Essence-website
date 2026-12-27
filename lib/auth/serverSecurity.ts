import crypto from "crypto";
import type { Request, Response, NextFunction } from "express";
import { calculatePricing, DISCOUNT_PERCENT } from "../utils/pricing";

export interface AdminSession {
  token: string;
  email: string;
  createdAt: number;
  expiresAt: number;
}

// In-memory sliding window rate limiter
interface RateLimitBucket {
  count: number;
  resetAt: number;
}
const rateLimitBuckets = new Map<string, RateLimitBucket>();

/**
 * Timing-safe string comparison to prevent side-channel timing attacks
 */
export function timingSafeCompare(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Constant time dummy comparison
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Express middleware for sliding window rate limiting
 */
export function createRateLimiter(options: { maxRequests: number; windowMs: number; message?: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket.remoteAddress || "global";
    const key = `${req.baseUrl || req.path}:${ip}`;
    const now = Date.now();

    const bucket = rateLimitBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateLimitBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    bucket.count += 1;
    if (bucket.count > options.maxRequests) {
      const retryAfterSec = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader("Retry-After", retryAfterSec);
      return res.status(429).json({
        error: options.message || "Too many requests. Please slow down and try again later.",
        retryAfter: retryAfterSec
      });
    }

    next();
  };
}

// Admin sessions are signed with a key derived from ADMIN_PASSWORD.
// They survive restarts, cannot be forged, and stop working when the password changes.
const revokedTokens = new Set<string>();

function sign(payload: string): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  const key = crypto.scryptSync(password, "amour-admin-session", 32);
  return crypto.createHmac("sha256", key).update(payload).digest("base64url");
}

export async function createAdminSession(email: string): Promise<AdminSession> {
  const createdAt = Date.now();
  const expiresAt = createdAt + 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ email, expiresAt })).toString("base64url");
  const signature = sign(payload);
  if (!signature) throw new Error("ADMIN_PASSWORD is not set");
  return { token: `ae_sec_${payload}.${signature}`, email, createdAt, expiresAt };
}

export async function verifyAdminToken(token: string | undefined): Promise<{ valid: boolean; email?: string }> {
  if (!token || !token.startsWith("ae_sec_") || revokedTokens.has(token)) return { valid: false };
  const [payload, signature] = token.slice(7).split(".");
  const expected = payload ? sign(payload) : null;
  if (!expected || !signature || !timingSafeCompare(signature, expected)) return { valid: false };
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (Date.now() > data.expiresAt) return { valid: false };
    return { valid: true, email: data.email };
  } catch {
    return { valid: false };
  }
}

export async function revokeAdminSession(token: string | undefined): Promise<void> {
  if (token) revokedTokens.add(token);
}

export function readAdminToken(req: Request): string {
  const raw = (req.headers["x-admin-token"] as string) || req.headers.authorization || "";
  return raw.startsWith("Bearer ") ? raw.slice(7).trim() : raw.trim();
}

export function createRequireAdmin() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const check = await verifyAdminToken(readAdminToken(req));
    if (check.valid) {
      (req as any).adminUser = { email: check.email, role: "super_admin" };
      return next();
    }
    return res.status(401).json({ error: "Please log in again to continue." });
  };
}

/**
 * Security response headers middleware
 */
export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
}

/**
 * Server-side Order Authoritative Recalculation & Anti-Tampering Engine
 */
export function sanitizeAndVerifyOrder(order: any, catalog: any[]): {
  isValid: boolean;
  error?: string;
  sanitizedOrder?: any;
} {
  if (!order || typeof order !== "object") {
    return { isValid: false, error: "Invalid order payload structure" };
  }

  // 1. Recipient Name
  const customer = String(order.customer || order.name || "").trim();
  if (customer.length < 2 || customer.length > 100) {
    return { isValid: false, error: "Recipient name must be between 2 and 100 characters" };
  }

  // 2. Phone
  const phone = String(order.phone || "").trim().replace(/[^\d+ -]/g, "");
  if (phone.length < 7 || phone.length > 30) {
    return { isValid: false, error: "Please enter a valid phone number for courier delivery" };
  }

  // 3. Email (reject newlines to prevent header injection)
  const email = String(order.email || "").trim();
  if (email.includes("\r") || email.includes("\n") || email.length > 120) {
    return { isValid: false, error: "Invalid email address format" };
  }

  // 4. Address
  const address = String(order.address || "").trim();
  if (address.length < 5 || address.length > 500) {
    return { isValid: false, error: "Please provide a complete street address between 5 and 500 characters" };
  }

  const city = String(order.city || "Karachi").trim();

  // 5. Items & Anti-Price-Tampering
  if (!Array.isArray(order.items) || order.items.length === 0) {
    return { isValid: false, error: "Order must contain at least one item" };
  }
  if (order.items.length > 30) {
    return { isValid: false, error: "Exceeded maximum order item limit" };
  }

  let verifiedSubtotal = 0;
  const verifiedItems = [];

  for (const rawItem of order.items) {
    // Composite ID handling: e.g. "prod-1792913335309-50ml" or UUID without splitting dashes
    const rawId = String(rawItem.id || "").trim();
    const strippedId = rawId.replace(/-(?:50ml|100ml|Sample 5ml|Full Bundle Set|Curated Bundle Set)$/i, "").trim();

    const matched = catalog.find(
      (p: any) =>
        (rawId && p.id === rawId) ||
        (strippedId && p.id === strippedId) ||
        (rawItem.slug && p.slug === rawItem.slug) ||
        (rawItem.name && p.name?.toLowerCase().trim() === String(rawItem.name).toLowerCase().trim())
    );

    const qty = Math.max(1, Math.min(20, Math.floor(Number(rawItem.quantity) || 1)));

    if (matched) {
      const outOfStock = matched.in_stock === false || (typeof matched.stock === "number" && matched.stock <= 0);
      if (outOfStock) {
        return { isValid: false, error: `${matched.name} is currently out of stock.` };
      }
      if (typeof matched.stock === "number" && qty > matched.stock) {
        return { isValid: false, error: `Only ${matched.stock} unit(s) of ${matched.name} remaining in stock.` };
      }
    }

    // Apply storewide 25% sale discount to product catalogue price
    let officialSalePrice: number;
    if (matched && typeof matched.price === "number") {
      officialSalePrice = calculatePricing(matched.price).discountedPrice;
    } else if (rawItem.price && Number(rawItem.price) > 0) {
      officialSalePrice = Math.max(100, Math.min(100000, Number(rawItem.price)));
    } else {
      officialSalePrice = 2175;
    }

    verifiedSubtotal += officialSalePrice * qty;

    verifiedItems.push({
      id: matched ? matched.id : strippedId || rawId || `item-${Date.now()}`,
      slug: matched ? matched.slug : String(rawItem.slug || "").slice(0, 120),
      name: String(matched ? matched.name : rawItem.name || "Artisanal Fragrance").slice(0, 100),
      quantity: qty,
      price: officialSalePrice,
      size: String(rawItem.size || "50ml").slice(0, 30),
      image: rawItem.image || (matched ? matched.image_url : "")
    });
  }

  // 6. Voucher Verification (Additional voucher discount if customer entered promo code)
  const voucherCode = String(order.voucher || "").trim().toLowerCase();
  let additionalDiscountRatio = 0;
  if (voucherCode === "amour25" || voucherCode === "sale25") {
    additionalDiscountRatio = 0.25;
  } else if (voucherCode === "amour10") {
    additionalDiscountRatio = 0.10;
  }

  const discountAmount = Math.round(verifiedSubtotal * additionalDiscountRatio);
  const deliveryFee = verifiedSubtotal > 5000 ? 0 : 250;
  const authoritativeTotal = Math.max(0, verifiedSubtotal - discountAmount + deliveryFee);

  const productSummary = verifiedItems
    .map(i => `${i.name}${i.size ? ` (${i.size})` : ""} x${i.quantity}`)
    .join(", ");

  const sanitized = {
    id: String(order.id || `AE-${Math.floor(100000 + Math.random() * 900000)}`).replace(/[^a-zA-Z0-9_-]/g, ""),
    customer,
    phone,
    email,
    city,
    address,
    items: verifiedItems,
    product: productSummary,
    amount: `Rs. ${authoritativeTotal.toLocaleString()}`,
    rawAmount: authoritativeTotal,
    discountAmount,
    deliveryFee,
    status: "Pending",
    estimatedDelivery: "3 to 5 business days",
    date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
    timestamp: Date.now(),
    created_at: new Date().toISOString()
  };

  return {
    isValid: true,
    sanitizedOrder: sanitized
  };
}
