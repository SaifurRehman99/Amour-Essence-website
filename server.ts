import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import os from "os";
import { execSync, execFileSync } from "child_process";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { buildDynamicSystemPrompt } from "./lib/ai/systemPrompt";
import { FALLBACK_PRODUCTS, Product } from "./lib/supabase/products";
import { initializeApp, getApps } from "firebase/app";
import { initializeFirestore, getFirestore, setLogLevel, doc, setDoc, deleteDoc, collection, getDocs, getDoc, updateDoc } from "firebase/firestore";
import { sendOrderConfirmationEmail } from "./lib/email/order-confirmation";
import {
  createAdminSession,
  verifyAdminToken,
  revokeAdminSession,
  createRequireAdmin,
  createRateLimiter,
  securityHeadersMiddleware,
  sanitizeAndVerifyOrder,
  timingSafeCompare,
  readAdminToken
} from "./lib/auth/serverSecurity";

// Silence internal offline/timeout warnings from WebChannel on server
try {
  setLogLevel('silent');
} catch (_) {}

// Initialize Firebase Firestore on server
let fbDb: any = null;
try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const cfg = JSON.parse(fs.readFileSync(configPath, "utf8"));
    const app = !getApps().length ? initializeApp(cfg) : getApps()[0];
    try {
      fbDb = initializeFirestore(app, {
        experimentalForceLongPolling: true,
      }, cfg.firestoreDatabaseId);
    } catch (initErr) {
      fbDb = getFirestore(app, cfg.firestoreDatabaseId);
    }
    console.log("Firebase Firestore initialized on server with db:", cfg.firestoreDatabaseId);
  }
} catch (e) {
  console.warn("Server-side Firebase init warning:", e);
}

// In-memory cache for live catalogue retrieval & extracted inline images
let serverProductsCache: Product[] | null = null;
let serverProductsCacheTime = 0;
const SERVER_CACHE_TTL = 1000 * 60; // 60 seconds cache (invalidated immediately on admin mutations)
const inlineImageCache = new Map<string, { buffer: Buffer; mimeType: string; etag: string }>();

function resolveLocalAssetPath(cleanPath: string): string | undefined {
  if (!cleanPath.startsWith("/") || cleanPath.startsWith("//") || cleanPath.startsWith("/api/")) {
    return undefined;
  }
  const [pathOnly, queryPart] = cleanPath.split("?");
  const rel = pathOnly.replace(/^\/+/, "");
  if (!rel) return undefined;

  const publicDir = path.join(process.cwd(), "public");
  const fullPath = path.join(publicDir, rel);
  if (!fullPath.startsWith(publicDir)) return undefined;

  try {
    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      return queryPart ? `${pathOnly}?${queryPart}` : pathOnly;
    }
    const webpRel = rel.replace(/\.[^/.]+$/, ".webp");
    const webpFull = path.join(publicDir, webpRel);
    if (fs.existsSync(webpFull) && fs.statSync(webpFull).isFile()) {
      return `/${webpRel}`;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizeServerImageUrl(url?: string, _product?: any): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  let trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("blob:")) return undefined;
  if (trimmed.startsWith("/assets/aistudio/")) {
    trimmed = trimmed.replace("/assets/aistudio/", "/images/");
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("/api/product-image/")
  ) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return resolveLocalAssetPath(trimmed);
  }
  return trimmed;
}

function getServerProductFallback(raw: any): string {
  const slug = String(raw?.slug || raw?.name || "").toLowerCase();
  if (slug.includes("ashborne")) return "/uploads/ashborne-cropped.webp";
  if (slug.includes("alpha")) return "/uploads/alpha-rush-cropped.webp";
  if (slug.includes("zenith")) return "/uploads/zenith-force-cropped.webp";
  if (slug.includes("velora")) return "/uploads/velora-cropped.webp";
  if (slug.includes("midnight")) return "/uploads/midnight-angel-cropped.webp";
  if (slug.includes("dominance")) return "/uploads/dominance-cropped.webp";
  if (slug.includes("crimson")) return "/images/crimson_belle_elite_cbb39ef1.webp";
  if (slug.includes("allura")) return "/uploads/allura-s-secret-cropped.webp";
  if (slug.includes("duo") || raw?.is_bundle || String(raw?.gender || "").toLowerCase() === "bundle") {
    return "/images/dominance_elite_b08bed1c.webp";
  }
  return "/uploads/ashborne-cropped.webp";
}

function getServerProductGalleryFallback(raw: any): string[] {
  const slug = String(raw?.slug || raw?.name || "").toLowerCase();
  let candidates: string[] = [];
  if (slug.includes("ashborne")) candidates = ["/ashborne-single.webp", "/ashborne-group.webp"];
  else if (slug.includes("alpha")) candidates = ["/alpha-rush-cinematic.webp", "/images/alpha_second_a2419a0d.webp"];
  else if (slug.includes("zenith")) candidates = ["/zenith-force-single.webp", "/zenith-force-group.webp", "/images/zeinth_edit_d40ccff3.webp"];
  else if (slug.includes("velora")) candidates = ["/velora-1.webp", "/velora-2.webp"];
  else if (slug.includes("midnight")) candidates = ["/midnight-angel-2.webp", "/midnight-angel-1.webp"];
  else if (slug.includes("dominance")) candidates = ["/images/dominance_elite_b08bed1c.webp"];
  else if (slug.includes("crimson")) candidates = ["/uploads/prod-cache-prod-1792913533151-main-ba992dedf5dab550.webp", "/uploads/prod-cache-prod-1792913533151-add-0-6c3e8b992116d971.webp"];
  else if (slug.includes("allura")) candidates = ["/uploads/allura-s-secret-cropped.webp"];
  else if (slug.includes("duo") || raw?.is_bundle || String(raw?.gender || "").toLowerCase() === "bundle") {
    candidates = ["/images/dominance_elite_b08bed1c.webp", "/images/crimson_belle_elite_cbb39ef1.webp"];
  }
  return candidates.map((u) => resolveLocalAssetPath(u)).filter((u): u is string => Boolean(u));
}

function cacheInlineImage(productId: string, slot: string, value?: string): string | undefined {
  if (!value || typeof value !== "string") return value;
  const clean = value.trim();
  if (clean.startsWith("blob:")) return undefined;
  if (!clean.startsWith("data:image/")) {
    return sanitizeServerImageUrl(clean);
  }
  const match = clean.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (!match) return undefined;

  const mimeType = match[1].toLowerCase();
  const base64Data = match[2].replace(/\s+/g, "");
  const cacheKey = `${productId}:${slot}`;
  const buffer = Buffer.from(base64Data, "base64");
  const hash = crypto.createHash("sha1").update(buffer).digest("hex").slice(0, 16);
  const etag = `"${hash}"`;
  inlineImageCache.set(cacheKey, { buffer, mimeType, etag });

  // Also persist to public/uploads so static/production serving & cold restarts always succeed
  const ext = mimeType.includes("png") ? "png" : mimeType.includes("jpeg") || mimeType.includes("jpg") ? "jpg" : "webp";
  const safeId = productId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
  const safeSlot = slot.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 16);
  const staticName = `prod-cache-${safeId}-${safeSlot}-${hash}.${ext}`;
  try {
    const uploadsDir = path.join(process.cwd(), "public/uploads");
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    const staticFile = path.join(uploadsDir, staticName);
    if (!fs.existsSync(staticFile)) {
      fs.writeFileSync(staticFile, buffer);
    }
    return `/uploads/${staticName}`;
  } catch {
    return `/api/product-image/${encodeURIComponent(productId)}/${encodeURIComponent(slot)}?v=${hash}`;
  }
}

function compressBufferToCompactWebpDataUrl(
  buffer: Buffer,
  fallbackMime = "image/webp",
  maxBinaryBytes = 155000
): { dataUrl: string; buffer: Buffer; ext: string } {
  const safeFallbackMime = fallbackMime.startsWith("image/") ? fallbackMime : "image/webp";
  const fallbackExt = safeFallbackMime.includes("png")
    ? "png"
    : safeFallbackMime.includes("jpeg") || safeFallbackMime.includes("jpg")
      ? "jpg"
      : "webp";

  // Try ImageMagick WebP optimization when available
  const tmpId = `ae-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
  const tmpIn = path.join(os.tmpdir(), `${tmpId}-in.${fallbackExt}`);
  const tmpOut = path.join(os.tmpdir(), `${tmpId}-out.webp`);
  try {
    fs.writeFileSync(tmpIn, buffer);
    const passes: Array<{ resize: string; quality: string }> = [
      { resize: "1000x1000>", quality: "82" },
      { resize: "850x850>", quality: "74" },
      { resize: "720x720>", quality: "66" },
    ];
    let bestBuf: Buffer | null = null;
    for (const pass of passes) {
      execFileSync("convert", [
        tmpIn,
        "-resize", pass.resize,
        "-strip",
        "-quality", pass.quality,
        tmpOut,
      ], { stdio: "ignore", timeout: 8000 });
      if (fs.existsSync(tmpOut)) {
        const outBuf = fs.readFileSync(tmpOut);
        if (outBuf.length > 0) {
          bestBuf = outBuf;
          if (outBuf.length <= maxBinaryBytes) break;
        }
      }
    }
    if (bestBuf && bestBuf.length > 0 && (bestBuf.length < buffer.length || safeFallbackMime !== "image/webp")) {
      return {
        dataUrl: `data:image/webp;base64,${bestBuf.toString("base64")}`,
        buffer: bestBuf,
        ext: "webp",
      };
    }
  } catch {
    // Fallback cleanly if convert binary is unavailable in runtime container
  } finally {
    try { if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn); } catch {}
    try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
  }

  return {
    dataUrl: `data:${safeFallbackMime};base64,${buffer.toString("base64")}`,
    buffer,
    ext: fallbackExt,
  };
}

function resolveImageForFirestoreStorage(
  productId: string,
  slot: string,
  value: unknown,
  maxBinaryBytes = 155000
): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("blob:")) return undefined;

  // 1. Data URI -> compact WebP (keep bytes permanently in Firestore, also warm cache)
  if (trimmed.startsWith("data:image/")) {
    const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!match) return undefined;
    const mimeType = match[1].toLowerCase();
    const rawBuf = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
    if (rawBuf.length === 0) return undefined;

    let finalDataUrl = trimmed;
    if (rawBuf.length > maxBinaryBytes || mimeType !== "image/webp") {
      const compacted = compressBufferToCompactWebpDataUrl(rawBuf, mimeType, maxBinaryBytes);
      finalDataUrl = compacted.dataUrl;
    }
    cacheInlineImage(productId, slot, finalDataUrl);
    return finalDataUrl;
  }

  // 2. Runtime /api/product-image/ URL -> reconstruct from inlineImageCache into permanent data URI
  if (trimmed.startsWith("/api/product-image/")) {
    const cleanPath = trimmed.split("?")[0];
    const parts = cleanPath.split("/").filter(Boolean); // ["api", "product-image", id, slot]
    const key = parts.length >= 4 ? `${decodeURIComponent(parts[2])}:${decodeURIComponent(parts[3])}` : `${productId}:${slot}`;
    const entry = inlineImageCache.get(key);
    if (entry) {
      const compacted = compressBufferToCompactWebpDataUrl(entry.buffer, entry.mimeType, maxBinaryBytes);
      return compacted.dataUrl;
    }
    return undefined;
  }

  // 3. Any /uploads/* file (including newly uploaded flacons or /uploads/prod-cache-*) -> embed bytes into Firestore so restarts/publishes never lose them
  if (trimmed.startsWith("/uploads/")) {
    const relPath = trimmed.split("?")[0].replace(/^\/+/, "");
    const uploadsDiskPath = path.join(process.cwd(), "public", relPath);
    if (fs.existsSync(uploadsDiskPath) && fs.statSync(uploadsDiskPath).isFile()) {
      const fileBuf = fs.readFileSync(uploadsDiskPath);
      const ext = path.extname(uploadsDiskPath).toLowerCase();
      const mime = ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/webp";
      const compacted = compressBufferToCompactWebpDataUrl(fileBuf, mime, maxBinaryBytes);
      cacheInlineImage(productId, slot, compacted.dataUrl);
      return compacted.dataUrl;
    }

    // Fallback: locate matching cached buffer by SHA-1 hash if filename is prod-cache-*-<hash>.*
    const hashMatch = trimmed.match(/-([a-f0-9]{16})\.[a-z0-9]+(?:\?.*)?$/i);
    if (hashMatch) {
      const targetHash = `"${hashMatch[1]}"`;
      for (const entry of inlineImageCache.values()) {
        if (entry.etag === targetHash) {
          const compacted = compressBufferToCompactWebpDataUrl(entry.buffer, entry.mimeType, maxBinaryBytes);
          return compacted.dataUrl;
        }
      }
    }
    return trimmed;
  }

  // 4. Repo-bundled static images (/images/*, /ashborne-single.webp, or external https:// URLs)
  return trimmed;
}

function invalidateServerProductsCache() {
  serverProductsCache = null;
  serverProductsCacheTime = 0;
}

async function getServerProducts(forceFresh = false): Promise<Product[]> {
  const now = Date.now();
  if (!forceFresh && serverProductsCache && (now - serverProductsCacheTime < SERVER_CACHE_TTL)) {
    return serverProductsCache;
  }

  try {
    if (fbDb) {
      const [snap, deletedSnap] = await Promise.all([
        getDocs(collection(fbDb, "products")),
        getDocs(collection(fbDb, "deleted_products")).catch(() => null),
      ]);
      if (!snap.empty) {
        const list: Product[] = [];
        snap.forEach(d => {
          const raw = d.data();
          const stockNum = typeof raw.stock === 'number' ? raw.stock : (raw.in_stock ? 15 : 0);
          const rawWithId = { ...raw, id: d.id };
          const hasExplicitAdditional = Array.isArray(raw.additional_images);
          const extractedAdd = hasExplicitAdditional
            ? raw.additional_images
                .map((img: string, idx: number) => cacheInlineImage(d.id, `add-${idx}`, img))
                .filter((u: any): u is string => Boolean(u && !u.startsWith("blob:")))
            : [];
          const optimizedAddRaw = hasExplicitAdditional
            ? extractedAdd
            : getServerProductGalleryFallback(rawWithId);
          const optimizedImg =
            cacheInlineImage(d.id, "main", raw.image_url) ||
            optimizedAddRaw[0] ||
            getServerProductFallback(rawWithId);
          const optimizedAdd = Array.from(new Set(optimizedAddRaw)).filter((u) => u !== optimizedImg);
          list.push({
            id: d.id,
            ...raw,
            image_url: optimizedImg,
            additional_images: optimizedAdd,
            stock: stockNum,
            in_stock: stockNum > 0 && raw.in_stock !== false
          } as Product);
        });
        if (list.length > 0) {
          const deletedIds = new Set<string>();
          if (deletedSnap && !deletedSnap.empty) {
            deletedSnap.forEach(d => {
              deletedIds.add(d.id);
              const s = d.data().slug;
              if (s) deletedIds.add(s);
            });
          }
          const filtered = list.filter(p => !deletedIds.has(p.id) && (!p.slug || !deletedIds.has(p.slug)));
          serverProductsCache = filtered;
          serverProductsCacheTime = now;
          return filtered;
        }
      }
    }
  } catch (err) {
    console.warn("Could not load products from Firestore on server, using fallbacks:", err);
  }

  serverProductsCache = FALLBACK_PRODUCTS;
  serverProductsCacheTime = now;
  return FALLBACK_PRODUCTS;
}

// Without NTFY_TOPIC the URL is invalid, so no alert is sent anywhere.
function ntfyUrl(): string {
  const topic = process.env.NTFY_TOPIC?.trim();
  if (!topic) console.warn("NTFY_TOPIC is not set: phone order alerts are off.");
  return topic ? `https://ntfy.sh/${encodeURIComponent(topic)}` : "";
}

function getAppBaseUrl(req: express.Request): string {
  if (process.env.CUSTOM_DOMAIN) {
    const cd = process.env.CUSTOM_DOMAIN.trim();
    return cd.startsWith("http") ? cd : `https://${cd}`;
  }
  if (process.env.APP_URL) {
    return process.env.APP_URL.trim();
  }
  const host = req.get("host");
  return `${req.protocol}://${host || 'amouressence.com'}`;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // Ensure uploads directory exists and serve statically
  const uploadsDir = path.join(process.cwd(), "public/uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  // Intelligent Image Accelerator: Transparent WebP negotiation + 30-day browser caching
  const serveOptimizedImage = (publicBaseDir: string) => {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      const ext = path.extname(req.path).toLowerCase();
      if (![".png", ".jpg", ".jpeg", ".jfif", ".webp"].includes(ext)) return next();

      const acceptHeader = req.headers.accept || "";
      const supportsWebp = acceptHeader.includes("image/webp");
      const cleanRelPath = req.path.replace(/^\/+/, "");
      const requestedFile = path.join(publicBaseDir, cleanRelPath);
      const webpPath = requestedFile.replace(/\.[^/.]+$/, ".webp");

      // Prefer lightweight WebP variant whenever browser supports it
      if (supportsWebp && ext !== ".webp" && fs.existsSync(webpPath)) {
        res.setHeader("Content-Type", "image/webp");
        res.setHeader("Vary", "Accept");
        res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
        return res.sendFile(webpPath);
      }

      // Serve requested file with long-lived immutable caching
      if (fs.existsSync(requestedFile)) {
        res.setHeader("Vary", "Accept");
        res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
        return res.sendFile(requestedFile);
      }

      // Fallback to webp if original extension was removed/converted
      if (fs.existsSync(webpPath)) {
        res.setHeader("Content-Type", "image/webp");
        res.setHeader("Vary", "Accept");
        res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
        return res.sendFile(webpPath);
      }

      next();
    };
  };

  const publicDir = path.join(process.cwd(), "public");
  const publicAssetsDir = path.join(publicDir, "assets");
  const distPath = path.join(process.cwd(), "dist");
  const distAssetsDir = path.join(distPath, "assets");
  const isProd = process.env.NODE_ENV === "production";

  app.use(
    "/uploads",
    serveOptimizedImage(uploadsDir),
    express.static(uploadsDir, { maxAge: '30d', immutable: true }),
    async (req, res) => {
      // Self-heal cold Cloud Run / fresh published containers when /uploads/prod-cache-* is requested before /api/products ran
      if ((req.method === "GET" || req.method === "HEAD") && req.path.includes("prod-cache-")) {
        try {
          await getServerProducts(true);
          const cleanRelPath = req.path.replace(/^\/+/, "");
          const hydratedFile = path.join(uploadsDir, cleanRelPath);
          if (hydratedFile.startsWith(uploadsDir) && fs.existsSync(hydratedFile)) {
            res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
            return res.sendFile(hydratedFile);
          }
        } catch {}
      }
      return res.status(404).end();
    }
  );

  // Serve both public/assets (uploaded/static images) and dist/assets (Vite production JS/CSS bundles)
  const assetsHandlers: express.RequestHandler[] = [
    serveOptimizedImage(publicAssetsDir),
    express.static(publicAssetsDir, { maxAge: '30d', immutable: true }),
  ];
  if (isProd) {
    assetsHandlers.push(express.static(distAssetsDir, { maxAge: '30d', immutable: true }));
  }
  app.use("/assets", ...assetsHandlers, (_req, res) => res.status(404).end());

  app.use("/images", serveOptimizedImage(path.join(publicDir, "images")), express.static(path.join(publicDir, "images"), { maxAge: '30d', immutable: true }), (_req, res) => res.status(404).end());
  app.use(serveOptimizedImage(publicDir));

  // Never let SPA serve index.html for missing image asset files
  app.use((req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD") {
      const ext = path.extname(req.path).toLowerCase();
      if ([".png", ".jpg", ".jpeg", ".jfif", ".webp", ".gif"].includes(ext)) {
        const cleanRel = req.path.replace(/^\/+/, "");
        const directFile = path.join(publicDir, cleanRel);
        const distFile = isProd ? path.join(distPath, cleanRel) : "";
        if (!fs.existsSync(directFile) && (!distFile || !fs.existsSync(distFile))) {
          return res.status(404).end();
        }
      }
    }
    next();
  });

  app.disable("x-powered-by");
  app.use(securityHeadersMiddleware);

  // Rate Limiters
  const loginLimiter = createRateLimiter({
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
    message: "Too many login attempts. Access temporarily restricted. Try again in 15 minutes."
  });

  const orderLimiter = createRateLimiter({
    maxRequests: 15,
    windowMs: 10 * 60 * 1000,
    message: "Order rate limit reached. Please wait before placing another order."
  });

  const aiLimiter = createRateLimiter({
    maxRequests: 35,
    windowMs: 60 * 1000,
    message: "Consultant query limit reached. Please wait a moment."
  });

  const requireAdmin = createRequireAdmin();

  const isAuthorizedAdminRequest = async (req: express.Request): Promise<boolean> =>
    (await verifyAdminToken(readAdminToken(req))).valid;

  const resolveCatalogProductDoc = async (item: any) => {
    if (!fbDb || !item) return null;
    const rawId = String(item.id || "").trim();
    const strippedId = rawId.replace(/-(?:50ml|100ml|Sample 5ml|Full Bundle Set|Curated Bundle Set)$/i, "").trim();
    const candidates = Array.from(new Set([rawId, strippedId].filter(Boolean)));

    for (const cand of candidates) {
      try {
        const ref = doc(fbDb, "products", cand);
        const snap = await getDoc(ref);
        if (snap.exists()) return { ref, snap };
      } catch {}
    }

    try {
      const catalog = await getServerProducts();
      const matched = catalog.find(
        (p) =>
          (rawId && p.id === rawId) ||
          (strippedId && p.id === strippedId) ||
          (item.slug && p.slug === item.slug) ||
          (item.name && p.name.toLowerCase().trim() === String(item.name).toLowerCase().trim())
      );
      if (matched?.id) {
        const ref = doc(fbDb, "products", matched.id);
        const snap = await getDoc(ref);
        if (snap.exists()) return { ref, snap };
      }
    } catch {}
    return null;
  };

  // Health probe
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Serve extracted inline product images with aggressive immutable caching
  app.get("/api/product-image/:id/:slot", async (req, res) => {
    const key = `${req.params.id}:${req.params.slot}`;
    let entry = inlineImageCache.get(key);
    if (!entry) {
      await getServerProducts();
      entry = inlineImageCache.get(key);
    }
    if (!entry) {
      return res.status(404).end();
    }
    if (req.headers["if-none-match"] === entry.etag) {
      return res.status(304).end();
    }
    res.setHeader("Content-Type", entry.mimeType);
    res.setHeader("ETag", entry.etag);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return res.send(entry.buffer);
  });

  // Public product catalogue endpoint (Live Firestore-backed, zero stale proxy/browser cache)
  app.get("/api/products", async (req, res) => {
    try {
      const forceFresh = req.query.fresh === "1" || req.query.fresh === "true";
      const products = await getServerProducts(forceFresh);
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      return res.json({ success: true, products });
    } catch (err: any) {
      console.error("Error serving /api/products:", err);
      return res.json({ success: true, products: FALLBACK_PRODUCTS });
    }
  });

  // --- ADMINISTRATOR AUTHENTICATION ENDPOINTS ---
  app.post("/api/admin/login", loginLimiter, async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const inputEmail = String(email).trim().toLowerCase();
      const inputPass = String(password);

      const configuredPass = process.env.ADMIN_PASSWORD;
      if (!configuredPass) {
        return res.status(503).json({ error: "Admin login is off until ADMIN_PASSWORD is added in Secrets." });
      }

      const targetEmail = (process.env.ADMIN_EMAIL || "saifurrehman32502@gmail.com").trim().toLowerCase();
      if (inputEmail !== targetEmail || !timingSafeCompare(inputPass, configuredPass)) {
        return res.status(401).json({ error: "Access Denied: Wrong email or password." });
      }

      const session = await createAdminSession(inputEmail);
      return res.json({
        success: true,
        token: session.token,
        user: {
          email: inputEmail,
          role: "super_admin"
        }
      });
    } catch (err: any) {
      console.error("[Auth] Login error:", err);
      return res.status(500).json({ error: "Internal authentication error." });
    }
  });

  app.get("/api/admin/notify-config", requireAdmin, (_req, res) => {
    res.json({ topic: process.env.NTFY_TOPIC?.trim() || "" });
  });

  app.get("/api/admin/verify", async (req, res) => {
    const rawHeader = (req.headers["x-admin-token"] as string) || req.headers.authorization;
    let token = "";
    if (rawHeader) {
      token = rawHeader.startsWith("Bearer ") ? rawHeader.slice(7).trim() : rawHeader.trim();
    }
    const check = await verifyAdminToken(token);
    if (!check.valid) {
      return res.status(401).json({ valid: false, error: "Invalid or expired session token." });
    }
    return res.json({ valid: true, email: check.email });
  });

  app.post("/api/admin/logout", async (req, res) => {
    const rawHeader = (req.headers["x-admin-token"] as string) || req.headers.authorization;
    let token = "";
    if (rawHeader) {
      token = rawHeader.startsWith("Bearer ") ? rawHeader.slice(7).trim() : rawHeader.trim();
    }
    await revokeAdminSession(token);
    return res.json({ success: true });
  });

  // Secure image upload (Restricted to Authorized Admins with strict file validation)
  app.post("/api/upload", requireAdmin, (req, res) => {
    try {
      const { image, filename } = req.body;
      if (!image || typeof image !== "string") {
        return res.status(400).json({ error: "No image payload provided" });
      }

      let buffer: Buffer;
      let ext = "jpg";

      if (image.startsWith("data:")) {
        const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const mime = matches[1].toLowerCase();
          if (mime.includes("png")) ext = "png";
          else if (mime.includes("webp")) ext = "webp";
          else if (mime.includes("jpeg") || mime.includes("jpg")) ext = "jpg";
          else {
            return res.status(400).json({ error: "Unsupported image MIME type. Only PNG, JPG, and WEBP are allowed." });
          }
          buffer = Buffer.from(matches[2], "base64");
        } else {
          const parts = image.split(",");
          buffer = Buffer.from(parts[1] || parts[0], "base64");
        }
      } else {
        buffer = Buffer.from(image, "base64");
      }

      // Max size check: 8MB limit
      if (buffer.length > 8 * 1024 * 1024) {
        return res.status(400).json({ error: "Image file exceeds maximum 8MB size limit." });
      }

      // Strict filename sanitization + unique suffix so 30-day immutable caching never shows stale image bytes
      const baseRaw = String(filename || "flacon")
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 36) || "flacon";
      const uniqueSuffix = `${Date.now().toString(36)}-${crypto.randomBytes(2).toString("hex")}`;
      const safeName = `${baseRaw}-${uniqueSuffix}`;

      const finalFileName = `${safeName}.${ext}`;
      const filePath = path.join(uploadsDir, finalFileName);
      fs.writeFileSync(filePath, buffer);

      // Automatically generate compact WebP version on upload + return inline dataUrl for permanent Firestore persistence
      const fallbackMime = ext === "png" ? "image/png" : ext === "jpg" ? "image/jpeg" : "image/webp";
      const compacted = compressBufferToCompactWebpDataUrl(buffer, fallbackMime, 155000);

      let responseFileName = finalFileName;
      if (compacted.ext === "webp") {
        const webpName = `${safeName}.webp`;
        fs.writeFileSync(path.join(uploadsDir, webpName), compacted.buffer);
        responseFileName = webpName;
      }

      const publicUrl = `/uploads/${responseFileName}`;
      return res.json({ success: true, url: publicUrl, dataUrl: compacted.dataUrl });
    } catch (err: any) {
      console.error("Upload handler error:", err);
      return res.status(500).json({ error: err.message || "Failed to process image upload" });
    }
  });

  // High-speed product save (Protected by requireAdmin)
  app.post("/api/products/save", requireAdmin, async (req, res) => {
    try {
      const { id, productData } = req.body;
      if (!productData) {
        return res.status(400).json({ error: "Missing productData" });
      }

      const productId = id || productData.id || crypto.randomUUID();
      const cleanedData: Record<string, any> = { ...productData };

      // Convert any uploaded /uploads/* image into compact permanent Firestore data:image/webp;base64,... bytes
      if (cleanedData.image_url !== undefined) {
        const permanentMain = resolveImageForFirestoreStorage(productId, "main", cleanedData.image_url, 155000);
        if (permanentMain !== undefined) {
          cleanedData.image_url = permanentMain;
        } else if (cleanedData.image_url === "") {
          cleanedData.image_url = "";
        } else {
          delete cleanedData.image_url;
        }
      }

      if (Array.isArray(cleanedData.additional_images)) {
        const mainCompare = typeof cleanedData.image_url === "string" ? cleanedData.image_url : "";
        const seen = new Set<string>();
        const normalizedAdd: string[] = [];
        cleanedData.additional_images.forEach((u: any, idx: number) => {
          const permanentAdd = resolveImageForFirestoreStorage(productId, `add-${idx}`, u, 145000);
          if (!permanentAdd || permanentAdd === mainCompare || seen.has(permanentAdd)) return;
          seen.add(permanentAdd);
          normalizedAdd.push(permanentAdd);
        });
        cleanedData.additional_images = normalizedAdd;
      }

      const finalData: Record<string, any> = {
        ...cleanedData,
        id: productId,
        updated_at: new Date().toISOString()
      };

      // Safety guard: ensure total Firestore document stays comfortably below 1 MiB limit even with many gallery images
      const docBytes = Buffer.byteLength(JSON.stringify(finalData), "utf8");
      if (docBytes > 880000) {
        const imgCount =
          (typeof finalData.image_url === "string" && finalData.image_url.startsWith("data:") ? 1 : 0) +
          (Array.isArray(finalData.additional_images)
            ? finalData.additional_images.filter((u: any) => typeof u === "string" && u.startsWith("data:")).length
            : 0);
        const perImgBudget = Math.max(45000, Math.floor(550000 / Math.max(1, imgCount)));
        if (typeof finalData.image_url === "string" && finalData.image_url.startsWith("data:")) {
          const shrunk = resolveImageForFirestoreStorage(productId, "main", finalData.image_url, perImgBudget);
          if (shrunk) finalData.image_url = shrunk;
        }
        if (Array.isArray(finalData.additional_images)) {
          finalData.additional_images = finalData.additional_images.map((u: any, idx: number) => {
            if (typeof u === "string" && u.startsWith("data:")) {
              return resolveImageForFirestoreStorage(productId, `add-${idx}`, u, perImgBudget) || u;
            }
            return u;
          });
        }
      }

      if (fbDb) {
        await setDoc(doc(fbDb, "products", productId), finalData, { merge: true });
      }
      invalidateServerProductsCache();

      return res.json({ success: true, id: productId, product: finalData });
    } catch (err: any) {
      console.error("Server product save error:", err);
      return res.status(500).json({ error: err.message || "Failed to save product" });
    }
  });

  // Delete product from database (Protected by requireAdmin)
  app.post("/api/products/delete", requireAdmin, async (req, res) => {
    try {
      const { id, slug } = req.body;
      if (!id) return res.status(400).json({ error: "Missing id" });

      if (fbDb) {
        try {
          await deleteDoc(doc(fbDb, "products", id));
        } catch (delErr) {
          console.warn("Server deleteDoc error:", delErr);
        }
        try {
          await setDoc(doc(fbDb, "deleted_products", id), {
            id,
            slug: slug || id,
            deleted_at: Date.now()
          }, { merge: true });
        } catch (tombErr) {
          console.warn("Server deleted_products tombstone error:", tombErr);
        }
      }
      if (serverProductsCache) {
        serverProductsCache = serverProductsCache.filter(p => p.id !== id && (!slug || p.slug !== slug));
      }
      invalidateServerProductsCache();
      return res.json({ success: true, id });
    } catch (err: any) {
      console.error("Server product delete error:", err);
      return res.status(500).json({ error: err.message || "Failed to delete product" });
    }
  });

  // 65 Days Order Retention Constant (in milliseconds)
  const ORDER_RETENTION_MS = 65 * 24 * 60 * 60 * 1000;

  // Get all orders from Firestore (Protected by requireAdmin - Customer PII Safeguard & 65-day Auto Purge)
  app.get("/api/orders", requireAdmin, async (req, res) => {
    try {
      if (!fbDb) {
        return res.json({ success: true, orders: [] });
      }
      const snap = await getDocs(collection(fbDb, "orders"));
      const list: any[] = [];
      const now = Date.now();
      const expiredDocIdsToDelete: string[] = [];

      snap.forEach(d => {
        const orderData = d.data() as any;
        const item: any = { id: d.id, ...orderData };

        // Check if order was fulfilled (Delivered) and 65 days have passed
        if (item.status === "Delivered") {
          const fulfillmentTime = item.fulfilledAt || item.timestamp || 0;
          if (fulfillmentTime > 0 && (now - fulfillmentTime) > ORDER_RETENTION_MS) {
            expiredDocIdsToDelete.push(d.id);
            return; // Skip adding to returned list
          }
        }

        list.push(item);
      });

      // Automatically delete fulfilled orders older than 65 days from Firestore database
      if (expiredDocIdsToDelete.length > 0) {
        console.log(`[Order Retention] Auto-deleting ${expiredDocIdsToDelete.length} fulfilled orders older than 65 days.`);
        expiredDocIdsToDelete.forEach(docId => {
          deleteDoc(doc(fbDb, "orders", docId)).catch(err => {
            console.warn(`[Order Retention] Failed to delete expired order ${docId}:`, err);
          });
        });
      }

      list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      return res.json({ success: true, orders: list, purgedCount: expiredDocIdsToDelete.length });
    } catch (err: any) {
      console.error("Error fetching orders:", err);
      return res.status(500).json({ error: err.message || "Failed to fetch orders" });
    }
  });

  // Create a new order with Rate Limiting, Input Sanitization, and Authoritative Price Verification
  app.post("/api/orders/create", orderLimiter, async (req, res) => {
    try {
      const rawOrder = req.body;
      if (!rawOrder) {
        return res.status(400).json({ error: "Missing order payload" });
      }

      // Fast-path for manual orders placed directly by authorized admin in Command Center
      if (rawOrder.isManual) {
        const authorized = await isAuthorizedAdminRequest(req);
        if (!authorized) {
          return res.status(401).json({ error: "Access Denied: Admin authorization required for manual order entry." });
        }
        const safeManualId = String(rawOrder.id || `AE-M${Math.floor(100000 + Math.random() * 900000)}`).replace(/[^a-zA-Z0-9_-]/g, "");
        const manualPayload = { ...rawOrder, id: safeManualId };
        if (fbDb) {
          await setDoc(doc(fbDb, "orders", safeManualId), manualPayload, { merge: true });
          if (Array.isArray(manualPayload.items) && manualPayload.items.length > 0 && manualPayload.status !== "Cancelled" && manualPayload.status !== "Returned") {
            for (const item of manualPayload.items) {
              try {
                const resolved = await resolveCatalogProductDoc(item);
                if (resolved) {
                  const pData = resolved.snap.data();
                  const currentStock = typeof pData.stock === 'number' ? pData.stock : (pData.in_stock ? 20 : 0);
                  const newStock = Math.max(0, currentStock - (item.quantity || 1));
                  await updateDoc(resolved.ref, {
                    stock: newStock,
                    in_stock: newStock > 0
                  });
                }
              } catch (stockErr) {
                console.warn("Could not decrement stock for manual order product:", item.id, stockErr);
              }
            }
            invalidateServerProductsCache();
          }
        }
        return res.json({ success: true, id: safeManualId, order: manualPayload });
      }

      // Fetch live verified catalog to prevent client-side price tampering
      const catalog = await getServerProducts();
      const verification = sanitizeAndVerifyOrder(rawOrder, catalog);

      if (!verification.isValid || !verification.sanitizedOrder) {
        return res.status(400).json({ error: verification.error || "Order validation failed" });
      }

      const finalOrder = verification.sanitizedOrder;

      // Automated customer confirmation email dispatch (Arriving in 3-5 days)
      if (finalOrder.email && finalOrder.email.includes("@")) {
        try {
          const emailResult = await sendOrderConfirmationEmail(finalOrder);
          finalOrder.emailSent = emailResult.success;
          finalOrder.emailSentAt = Date.now();
          finalOrder.emailDeliveryStatus = emailResult.channel;
          if (emailResult.previewUrl) {
            finalOrder.emailPreviewUrl = emailResult.previewUrl;
          }
          console.log(`[Order] Confirmation email dispatched for ${finalOrder.id} to ${finalOrder.email} via ${emailResult.channel}`);
        } catch (emailErr: any) {
          console.error(`[Order] Error sending confirmation email for ${finalOrder.id}:`, emailErr);
          finalOrder.emailSent = false;
          finalOrder.emailDeliveryError = emailErr.message || "Failed to dispatch email";
        }
      }

      // Guaranteed push notification dispatched securely from server with Max Priority (Priority 5) for instant loud mobile alert
      const safeAmount = (finalOrder.amount || '').replace(/[^\x20-\x7E]/g, '').trim();
      const pushTitle = `NEW ORDER: ${safeAmount || 'Rs. 0'}`;
      const pushMessage = `New order ${finalOrder.id}. Total: ${finalOrder.amount}. Open the admin dashboard for details.`;

      const appBaseUrl = getAppBaseUrl(req);

      fetch(ntfyUrl(), {
        method: 'POST',
        body: pushMessage,
        headers: {
          'Title': pushTitle,
          'Tags': 'tada,package,moneybag,bell',
          'Priority': '5',
          'X-Priority': '5',
          'Click': `${appBaseUrl}/admin`,
          'Actions': `view, Open Admin, ${appBaseUrl}/admin`
        }
      }).catch(err => console.warn("[Order] Push notification notice:", err.message));

      if (fbDb) {
        await setDoc(doc(fbDb, "orders", finalOrder.id), finalOrder, { merge: true });

        // Decrement stock in products if items array is present
        if (Array.isArray(finalOrder.items) && finalOrder.items.length > 0) {
          for (const item of finalOrder.items) {
            try {
              const resolved = await resolveCatalogProductDoc(item);
              if (resolved) {
                const pData = resolved.snap.data();
                const currentStock = typeof pData.stock === 'number' ? pData.stock : (pData.in_stock ? 20 : 0);
                const newStock = Math.max(0, currentStock - (item.quantity || 1));
                await updateDoc(resolved.ref, {
                  stock: newStock,
                  in_stock: newStock > 0
                });
              }
            } catch (stockErr) {
              console.warn("Could not decrement stock for product:", item.id, stockErr);
            }
          }
          invalidateServerProductsCache();
        }
      }

      return res.json({ success: true, id: finalOrder.id, order: finalOrder });
    } catch (err: any) {
      console.error("Error creating order:", err);
      return res.status(500).json({ error: err.message || "Failed to create order" });
    }
  });

  // Test Push Notification endpoint so admin can test phone alert instantly
  app.post("/api/notify-test", requireAdmin, async (req, res) => {
    try {
      const appBaseUrl = getAppBaseUrl(req);
      const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const testTitle = `Amour Essence Mobile Alert Test (${nowStr})`;
      const testMessage = `Test Push Notification (Max Priority)\n\n✅ Your mobile phone is connected to the Amour Essence live orders topic (${process.env.NTFY_TOPIC}).\n\nIf your phone vibrated or played sound, background alerts are working! If it only arrived silently, please enable "Pop on screen" and set Battery to "Unrestricted".`;

      const ntfyRes = await fetch(ntfyUrl(), {
        method: 'POST',
        body: testMessage,
        headers: {
          'Title': testTitle,
          'Tags': 'bell,loudspeaker,tada',
          'Priority': '5',
          'X-Priority': '5',
          'Click': `${appBaseUrl}/admin`,
          'Actions': `view, Open Admin Dashboard, ${appBaseUrl}/admin`
        }
      });

      if (!ntfyRes.ok) {
        throw new Error(`ntfy server returned status ${ntfyRes.status}`);
      }

      return res.json({
        success: true,
        topic: process.env.NTFY_TOPIC,
        message: 'High priority alert dispatched successfully to your phone!'
      });
    } catch (err: any) {
      console.error("Error in /api/notify-test:", err);
      return res.status(500).json({ error: err.message || "Failed to dispatch test notification" });
    }
  });

  // Re-send or manually trigger order confirmation email (Protected by requireAdmin)
  app.post("/api/orders/send-email", requireAdmin, async (req, res) => {
    try {
      const { id, email, order: directOrder } = req.body;
      if (!id && !directOrder) {
        return res.status(400).json({ error: "Missing order id or order payload" });
      }

      let orderToEmail = directOrder;
      if (!orderToEmail && fbDb && id) {
        const snap = await getDoc(doc(fbDb, "orders", id));
        if (snap.exists()) {
          orderToEmail = { id: snap.id, ...snap.data() };
        }
      }

      if (!orderToEmail) {
        return res.status(404).json({ error: "Order not found" });
      }

      if (email) {
        orderToEmail.email = email;
      }

      const emailResult = await sendOrderConfirmationEmail(orderToEmail);

      if (fbDb && orderToEmail.id) {
        await updateDoc(doc(fbDb, "orders", orderToEmail.id), {
          emailSent: emailResult.success,
          emailSentAt: Date.now(),
          emailDeliveryStatus: emailResult.channel,
          ...(orderToEmail.email ? { email: orderToEmail.email } : {})
        }).catch(() => {});
      }

      return res.json({
        success: emailResult.success,
        channel: emailResult.channel,
        messageId: emailResult.messageId,
        previewUrl: emailResult.previewUrl
      });
    } catch (err: any) {
      console.error("Error in /api/orders/send-email:", err);
      return res.status(500).json({ error: err.message || "Failed to send email" });
    }
  });

  // Update order status with Return Order support & Restock feature (Protected by requireAdmin)
  app.post("/api/orders/update-status", requireAdmin, async (req, res) => {
    try {
      const { id, newStatus, status, returnReason, restock, notes, trackingNumber } = req.body;
      const targetStatus = newStatus || status;
      if (!id || !targetStatus) {
        return res.status(400).json({ error: "Missing id or status" });
      }

      if (fbDb) {
        const orderRef = doc(fbDb, "orders", id);
        const orderSnap = await getDoc(orderRef);
        const currentData = orderSnap.exists() ? orderSnap.data() : {};

        const updatePayload: any = {
          status: targetStatus,
          updated_at: new Date().toISOString()
        };

        if (notes !== undefined) updatePayload.notes = notes;
        if (trackingNumber !== undefined) updatePayload.trackingNumber = trackingNumber;

        // Fulfilled order timestamping for 65-day auto retention policy
        if (targetStatus === 'Delivered') {
          updatePayload.fulfilledAt = currentData.fulfilledAt || Date.now();
          updatePayload.fulfilledDate = currentData.fulfilledDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        }

        // Cancelled order handling
        if (targetStatus === 'Cancelled') {
          updatePayload.cancelledAt = currentData.cancelledAt || Date.now();
          updatePayload.cancelledReason = returnReason || "Cancelled by Customer / Admin";
          // If order was cancelled and items were not restocked yet, automatically restock them
          if (restock === true && !currentData.restocked && Array.isArray(currentData.items)) {
            for (const item of currentData.items) {
              try {
                const resolved = await resolveCatalogProductDoc(item);
                if (resolved) {
                  const pData = resolved.snap.data();
                  const currentStock = typeof pData.stock === 'number' ? pData.stock : (pData.in_stock ? 20 : 0);
                  const newStock = currentStock + (item.quantity || 1);
                  await updateDoc(resolved.ref, { stock: newStock, in_stock: true });
                }
              } catch (restockErr) {
                console.warn("Could not restock cancelled item:", item.id, restockErr);
              }
            }
            updatePayload.restocked = true;
            invalidateServerProductsCache();
          }
        }

        // Return order handling
        if (targetStatus === 'Returned') {
          updatePayload.returnReason = returnReason || currentData.returnReason || "Customer Return";
          updatePayload.returnDate = currentData.returnDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          updatePayload.returnTimestamp = currentData.returnTimestamp || Date.now();

          // Restock inventory if requested and not yet restocked
          if (restock === true && !currentData.restocked && Array.isArray(currentData.items)) {
            for (const item of currentData.items) {
              try {
                const resolved = await resolveCatalogProductDoc(item);
                if (resolved) {
                  const pData = resolved.snap.data();
                  const currentStock = typeof pData.stock === 'number' ? pData.stock : (pData.in_stock ? 20 : 0);
                  const newStock = currentStock + (item.quantity || 1);
                  await updateDoc(resolved.ref, {
                    stock: newStock,
                    in_stock: true
                  });
                }
              } catch (restockErr) {
                console.warn("Could not restock product:", item.id, restockErr);
              }
            }
            updatePayload.restocked = true;
            invalidateServerProductsCache();
          }
        }

        await setDoc(orderRef, updatePayload, { merge: true });
        return res.json({ success: true, order: { ...currentData, ...updatePayload } });
      }

      return res.json({ success: true, id, status: targetStatus });
    } catch (err: any) {
      console.error("Error updating order status:", err);
      return res.status(500).json({ error: err.message || "Failed to update order status" });
    }
  });

  // Delete an order permanently (Protected by requireAdmin)
  app.post("/api/orders/delete", requireAdmin, async (req, res) => {
    try {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: "Missing id" });
      if (fbDb) {
        try {
          const docRef = doc(fbDb, "orders", id);
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            const data = snap.data();
            if (data && data.status !== 'Returned' && data.status !== 'Cancelled' && data.status !== 'Delivered' && !data.restocked && Array.isArray(data.items)) {
              for (const item of data.items) {
                const resolved = await resolveCatalogProductDoc(item);
                if (resolved) {
                  const pData = resolved.snap.data();
                  const currentStock = typeof pData.stock === 'number' ? pData.stock : (pData.in_stock ? 20 : 0);
                  await updateDoc(resolved.ref, { stock: currentStock + (item.quantity || 1), in_stock: true }).catch(() => {});
                }
              }
              invalidateServerProductsCache();
            }
          }
        } catch (e) {
          console.warn("Restock on order delete error:", e);
        }
        await deleteDoc(doc(fbDb, "orders", id));
      }
      return res.json({ success: true, id });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || "Failed to delete order" });
    }
  });

  // AI Fragrance Chatbot (Rate-limited & length-guarded against cost exhaustion / prompt injection)
  app.post("/api/chat", aiLimiter, async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is missing." });
      }

      const { message, history } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message string is required." });
      }

      // Input length guard: prevent oversized prompts / Denial of Wallet
      if (message.length > 1500) {
        return res.status(400).json({ error: "Message exceeds 1,500 character limit. Please shorten your question." });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      let contents = [];
      if (history && Array.isArray(history)) {
         // Cap history to recent 20 messages to control context tokens
         const validHistory = history.filter(msg => msg.id !== 'welcome').slice(-20);
         contents = validHistory.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: String(msg.content || "").slice(0, 1500) }]
         }));
      }
      contents.push({ role: 'user', parts: [{ text: message }] });

      // Retrieve latest verified product catalogue dynamically
      const products = await getServerProducts();
      const dynamicSystemPrompt = buildDynamicSystemPrompt(products);

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents,
        config: {
          systemInstruction: dynamicSystemPrompt,
          temperature: 0.7,
        }
      });

      res.json({ response: response.text });
    } catch (error: any) {
      console.error("Gemini Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate content" });
    }
  });

  // AI Semantic Perfume Search (Rate-limited & length-guarded)
  app.post("/api/search", aiLimiter, async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY is missing." });
      }
      
      const { query, products } = req.body;
      
      if (!query || typeof query !== "string" || !products || !Array.isArray(products)) {
         return res.status(400).json({ error: "Missing query string or products list." });
      }

      if (query.length > 300) {
        return res.status(400).json({ error: "Search query exceeds 300 characters." });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `
You are an expert fragrance consultant. The user is searching for: "${query.replace(/"/g, "'")}"

Here is the JSON list of available perfumes and fragrance bundles:
${JSON.stringify(products.slice(0, 50).map((p: any) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  notes: [...(p.top_notes||[]), ...(p.heart_notes||[]), ...(p.base_notes||[])].join(', '),
  family: p.fragrance_family,
  occasion: (p.occasion||[]).join(', '),
  gender: p.gender,
  is_bundle: Boolean(p.is_bundle || p.gender?.toLowerCase() === 'bundle'),
  bundle_items: p.bundle_items || [],
  price: p.price,
  sillage: p.sillage,
  longevity: p.longevity
})))}

Analyze the user's intent. Consider:
1. Typos, gender keywords, occasions, scent families, notes, and pricing.
2. Note that the catalogue includes both individual/singular perfume flacons AND curated Luxury Fragrance Bundles.
3. If the user's query resembles what a bundle offers (e.g. duo, trio, bundle, gift set, day & night pair, his and hers, or notes found in the bundle), include the matching Bundle AND also include the corresponding singular individual perfume options so the customer has both choices!

Return ONLY a valid JSON array of the matching product IDs. Do not include any other text, markdown formatting, or explanations. 
If none match, return an empty array [].
Example output: ["11111111-1111-1111-1111-111111111111"]
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
        }
      });
      
      let matchedIds = [];
      try {
        let rawText = response.text?.trim() || "[]";
        // Strip markdown code block if present
        rawText = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
        matchedIds = JSON.parse(rawText);
      } catch (e) {
        console.error("Failed to parse Gemini search response", e);
      }

      res.json({ matchedIds });
    } catch (error: any) {
      console.error("Gemini Search Error:", error);
      res.status(500).json({ error: error.message || "Failed to search" });
    }
  });

  // Push notification endpoint (Protected to prevent spam relay abuse)
  app.post("/api/notify-order", requireAdmin, async (req, res) => {
    try {
      const { message, title } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Missing message" });
      }

      await fetch(ntfyUrl(), {
        method: 'POST',
        body: message.slice(0, 2000),
        headers: {
          'Title': String(title || 'Admin Alert').slice(0, 100),
          'Tags': 'tada,package',
          'Priority': 'urgent'
        }
      });

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error sending push notification via server:", error);
      res.status(500).json({ error: "Notification failed" });
    }
  });

  // Vite middleware for development
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath, { index: false }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ error: 'API endpoint not found' });
      }
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Pre-warm server products cache so first client request responds in < 2ms
    getServerProducts().catch(() => {});
  });
}

startServer();
