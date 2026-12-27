import { db } from '../firebase/client';
import { collection, getDocs, query, where, orderBy, limit, getDoc, doc, deleteDoc, setDoc } from "firebase/firestore";

export interface Product {
  id: string;
  slug: string;
  name: string;
  price: number;
  compare_at_price?: number;
  image_url?: string;
  additional_images?: string[];
  gender: string; // 'men' | 'women' | 'unisex' | 'bundle'
  is_bundle?: boolean;
  bundle_items?: string[];
  fragrance_family: string;
  sillage: string;
  in_stock: boolean;
  stock?: number;
  top_notes?: string[];
  heart_notes?: string[];
  base_notes?: string[];
  longevity?: string;
  description?: string;
  occasion?: string[];
  recommended_seasons?: string;
  fragrance_personality?: string;
  customer_appeal?: string;
}

export function isProductInStock(product?: Product | null): boolean {
  if (!product) return false;
  if (product.in_stock === false) return false;
  if (typeof product.stock === 'number' && product.stock <= 0) return false;
  return true;
}

export function getFallbackProductImage(product?: Partial<Product> | null): string {
  const key = String(product?.slug || product?.name || "").toLowerCase();
  if (key.includes("ashborne")) return "/uploads/ashborne-cropped.webp";
  if (key.includes("alpha")) return "/uploads/alpha-rush-cropped.webp";
  if (key.includes("zenith")) return "/uploads/zenith-force-cropped.webp";
  if (key.includes("velora")) return "/uploads/velora-cropped.webp";
  if (key.includes("midnight")) return "/uploads/midnight-angel-cropped.webp";
  if (key.includes("dominance")) return "/uploads/dominance-cropped.webp";
  if (key.includes("crimson")) return "/images/crimson_belle_elite_cbb39ef1.webp";
  if (key.includes("allura")) return "/uploads/allura-s-secret-cropped.webp";
  if (key.includes("duo") || product?.is_bundle || String(product?.gender || "").toLowerCase() === "bundle") {
    return "/images/dominance_elite_b08bed1c.webp";
  }
  return "/uploads/ashborne-cropped.webp";
}

function cleanImageUrl(url?: string): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("blob:")) return undefined;
  if (trimmed.startsWith("/assets/aistudio/")) {
    return trimmed.replace("/assets/aistudio/", "/images/");
  }
  return trimmed;
}

function normalizeLongevity(longevity?: string): string {
  const raw = typeof longevity === "string" ? longevity.trim() : "";
  if (!raw) return "8+ Hours";
  const match = raw.match(/\d+/);
  if (!match) return raw;
  const minHours = parseInt(match[0], 10);
  return Number.isFinite(minHours) && minHours < 8 ? "8+ Hours" : raw;
}

export function sanitizeProductImages(product: Product): Product {
  const cleanAdd = Array.isArray(product.additional_images)
    ? product.additional_images.map(cleanImageUrl).filter((u): u is string => Boolean(u))
    : [];
  const cleanMain = cleanImageUrl(product.image_url) || cleanAdd[0] || getFallbackProductImage(product);
  return {
    ...product,
    image_url: cleanMain,
    additional_images: cleanAdd,
    longevity: normalizeLongevity(product.longevity),
  };
}

export const FALLBACK_PRODUCTS: Product[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    slug: 'ashborne',
    name: 'Ashborne',
    price: 4500,
    compare_at_price: 5500,
    image_url: '/uploads/ashborne-cropped.webp',
    additional_images: ['/ashborne-single.webp', '/ashborne-group.webp'],
    gender: 'men',
    fragrance_family: 'Woody · Earthy · Floral · Oriental',
    top_notes: ['Truffle-style earthy notes', 'Blackcurrant', 'Citrus accords'],
    heart_notes: ['Orchid', 'Warm spices', 'Dark floral nuances'],
    base_notes: ['Patchouli', 'Incense', 'Chocolate-like warmth', 'Woody accords'],
    sillage: 'strong',
    longevity: '8+ Hours',
    in_stock: true,
    description: '**Distinctive by nature. Refined by choice.**\n\nFor those who prefer character over the ordinary, Ashborne blends earthy depth with unusual floral richness and a smooth woody finish. Its layered personality feels polished, intriguing and quietly luxurious.',
    occasion: ['Formal events', 'Evening dinners', 'Business occasions', 'Special gatherings'],
    recommended_seasons: 'Especially suited to autumn and winter, or cool evenings',
    fragrance_personality: 'Mysterious · Elegant · Earthy · Distinctive',
    customer_appeal: 'Ashborne is a choice for the fragrance lover who wants something memorable, refined and different from the usual fresh scents.'
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    slug: 'alpha-rush',
    name: 'Alpha Rush',
    price: 3800,
    compare_at_price: 4600,
    image_url: '/uploads/alpha-rush-cropped.webp',
    additional_images: [
      '/alpha-rush-cinematic.webp',
      '/images/alpha_second_a2419a0d.webp'
    ],
    gender: 'men',
    fragrance_family: 'Woody · Spicy · Amber',
    top_notes: ['Cardamom', 'Saffron', 'Bright citrus accords'],
    heart_notes: ['Aromatic spices', 'Lavender', 'Warm floral nuances'],
    base_notes: ['Amber', 'Vanilla', 'Musk', 'Rich woody accords'],
    sillage: 'moderate',
    longevity: '8+ Hours',
    in_stock: true,
    description: '**Make your presence impossible to ignore.**\n\nStep into the room with confidence. Alpha Rush opens with a lively aromatic spark before unfolding into a warm, spicy heart and a smooth, enveloping base. Its bold character is made for the man who enjoys making an impression without saying a word.',
    occasion: ['Evening outings', 'Date nights', 'Celebrations', 'Parties', 'Dressed-up occasions'],
    recommended_seasons: 'Especially suited to autumn, winter and cooler evenings',
    fragrance_personality: 'Bold · Warm · Confident · Magnetic',
    customer_appeal: 'Choose Alpha Rush when you want a fragrance with presence—rich enough for the evening, polished enough to feel sophisticated.'
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    slug: 'zenith-force',
    name: 'Zenith Force',
    price: 5200,
    compare_at_price: 6500,
    image_url: '/uploads/zenith-force-cropped.webp',
    additional_images: ['/zenith-force-single.webp', '/zenith-force-group.webp'],
    gender: 'men',
    fragrance_family: 'Fresh · Aquatic · Fruity · Woody',
    top_notes: ['Grapefruit', 'Mandarin', 'Refreshing marine accords'],
    heart_notes: ['Bay leaf', 'Jasmine', 'Aromatic notes'],
    base_notes: ['Ambergris-style accords', 'Guaiac wood', 'Oakmoss', 'Patchouli'],
    sillage: 'enormous',
    longevity: '10+ Hours',
    in_stock: true,
    description: '**Fresh energy. Unmistakable confidence.**\n\nBright, crisp and full of movement, Zenith Force brings a refreshing burst of citrus and marine character together with aromatic depth. It is the kind of scent that feels clean, uplifting and ready for whatever the day brings.',
    occasion: ['University', 'Office', 'Daytime meetings', 'Casual outings', 'Travel', 'Summer plans'],
    recommended_seasons: 'Best in spring and summer; versatile for everyday wear',
    fragrance_personality: 'Fresh · Energetic · Clean · Adventurous',
    customer_appeal: 'Reach for Zenith Force when you want to feel refreshed, put-together and effortlessly approachable.'
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    slug: 'velora',
    name: 'Velora',
    price: 2299,
    compare_at_price: 5000,
    image_url: '/uploads/velora-cropped.webp',
    additional_images: ['/velora-1.webp', '/velora-2.webp'],
    gender: 'women',
    fragrance_family: 'Floral · Fruity · Fresh',
    top_notes: ['Mandarin', 'Pear', 'Red berry accords'],
    heart_notes: ['Gardenia', 'Jasmine', 'Creamy white florals'],
    base_notes: ['Soft musk', 'Patchouli', 'Gentle sweet warmth'],
    sillage: 'moderate',
    longevity: '8+ Hours',
    in_stock: true,
    description: '**Let your elegance bloom.**\n\nFresh, graceful and full of feminine charm, Velora opens with a bright fruity sparkle and blossoms into a delicate floral heart. A soft, warm finish gives this fragrance an elegant balance that feels beautiful without trying too hard.',
    occasion: ['Brunches', 'Daytime dates', 'Office wear', 'Weddings', 'Get-togethers', 'Everyday moments'],
    recommended_seasons: 'Ideal for spring and summer; lovely for daytime wear',
    fragrance_personality: 'Graceful · Romantic · Fresh · Feminine',
    customer_appeal: 'Velora is for the woman who loves a fresh floral scent that feels polished, uplifting and effortlessly elegant.'
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    slug: 'midnight-angel',
    name: 'Midnight Angel',
    price: 4800,
    compare_at_price: 5800,
    image_url: '/uploads/midnight-angel-cropped.webp',
    additional_images: ['/midnight-angel-2.webp', '/midnight-angel-1.webp'],
    gender: 'women',
    fragrance_family: 'Sweet · Fruity · Floral · Gourmand',
    top_notes: ['Sweet berries', 'Juicy fruity accords'],
    heart_notes: ['Jasmine', 'Rose', 'Delicate white florals'],
    base_notes: ['Vanilla', 'Caramel', 'Soft musk', 'Creamy sweet accords'],
    sillage: 'strong',
    longevity: '8+ Hours',
    in_stock: true,
    description: '**A little sweetness. A lot of magic.**\n\nPlayful, delicious and beautifully feminine, Midnight Angel surrounds you with a candy-like sweetness softened by delicate florals. It feels joyful and enchanting—like your favourite sweet treat dressed up for a special night.',
    occasion: ['Dates', 'Parties', 'Shopping', 'Casual outings', 'Celebrations', 'Relaxed evenings'],
    recommended_seasons: 'Lovely for spring and autumn; especially cosy in cooler weather',
    fragrance_personality: 'Sweet · Playful · Charming · Enchanting',
    customer_appeal: 'Pick Midnight Angel if you love sweet, candy-inspired fragrances with a soft floral touch.'
  },
  {
    id: 'prod-1792913335309',
    slug: 'dominance',
    name: 'Dominance',
    price: 2900,
    compare_at_price: 3500,
    image_url: '/uploads/dominance-cropped.webp',
    additional_images: ['/images/dominance_elite_b08bed1c.webp'],
    gender: 'men',
    fragrance_family: 'Oriental · Spicy · Woody · Warm',
    top_notes: ['Black pepper', 'Pineapple', 'Tobacco-style accords'],
    heart_notes: ['Coffee', 'Patchouli', 'Soft iris nuances'],
    base_notes: ['Vanilla', 'Amber', 'Benzoin', 'Dry woods'],
    sillage: 'strong',
    longevity: '9+ Hours',
    in_stock: true,
    stock: 6,
    description: '**Own your moment. Leave a lasting impression.**\n\nDominance is made for a strong, self-assured presence. Its spicy opening leads into a rich, textured heart before settling into a warm and smooth base. The result is a confident fragrance with depth, character and unmistakable attitude.',
    occasion: ['Evening dinners', 'Formal gatherings', 'Special occasions', 'Celebrations', 'Nights out'],
    recommended_seasons: 'Particularly suited to autumn and winter',
    fragrance_personality: 'Powerful · Warm · Assertive · Sophisticated',
    customer_appeal: 'Choose Dominance when you want a richer, more intense scent that complements a confident look.'
  },
  {
    id: 'prod-1792913533151',
    slug: 'crimson-belle',
    name: 'Crimson Belle',
    price: 2900,
    compare_at_price: 3500,
    image_url: '/images/crimson_belle_elite_cbb39ef1.webp',
    additional_images: ['/uploads/prod-cache-prod-1792913533151-main-ba992dedf5dab550.webp', '/uploads/prod-cache-prod-1792913533151-add-0-6c3e8b992116d971.webp'],
    gender: 'women',
    fragrance_family: 'Fruity · Floral · Sweet · Gourmand',
    top_notes: ['Blood orange', 'Mandarin', 'Red berry accords'],
    heart_notes: ['Gardenia', 'Jasmine', 'Orange blossom', 'Honeyed floral notes'],
    base_notes: ['Patchouli', 'Caramel', 'Beeswax-style warmth', 'Musk'],
    sillage: 'moderate',
    longevity: '8+ Hours',
    in_stock: true,
    stock: 6,
    description: '**Turn every entrance into a moment.**\n\nConfident, glamorous and deliciously expressive, Crimson Belle pairs sparkling fruity notes with opulent florals and a warm, sweet finish. It is a statement-making fragrance for moments when you want to feel dressed up, radiant and unforgettable.',
    occasion: ['Parties', 'Weddings', 'Romantic dinners', 'Celebrations', 'Evening events'],
    recommended_seasons: 'Especially suited to autumn and winter; beautiful for special evenings',
    fragrance_personality: 'Glamorous · Sensual · Sweet · Attention-grabbing',
    customer_appeal: 'Crimson Belle is for the woman who loves a bold, sweet floral fragrance and enjoys being remembered.'
  },
  {
    id: 'prod-1792913658328',
    slug: 'allura-s-secret',
    name: "Allura's Secret",
    price: 2900,
    compare_at_price: 3000,
    image_url: '/uploads/allura-s-secret-cropped.webp',
    additional_images: ['/uploads/allura-s-secret-cropped.webp'],
    gender: 'women',
    fragrance_family: 'Floral · Fruity · Sweet · Musky',
    top_notes: ['Fresh citrus', 'Fruity accords'],
    heart_notes: ['Rose', 'Jasmine', 'Luminous white florals'],
    base_notes: ['Vanilla', 'Musk', 'Amber', 'Soft woody accords'],
    sillage: 'moderate',
    longevity: '8+ Hours',
    in_stock: true,
    stock: 5,
    description: '**Your charm. Your secret. Your signature.**\n\nAllura’s Secret is a graceful blend of bright fruity freshness, romantic florals and a soft sensual finish. Feminine and captivating, it brings a touch of mystery to everyday moments and a little extra magic to special ones.',
    occasion: ['Romantic dates', 'Evening outings', 'Parties', 'Dinners', 'Special celebrations'],
    recommended_seasons: 'Versatile across the year; especially lovely in spring and autumn',
    fragrance_personality: 'Romantic · Charming · Softly sensual · Elegant',
    customer_appeal: 'Choose Allura’s Secret when you want a feminine floral scent with a sweet, memorable finish.'
  },
  {
    id: 'bundle-1793905197078',
    slug: 'luxury-fragrance-duo',
    name: 'Luxury Fragrance Duo',
    price: 5999,
    compare_at_price: 9000,
    image_url: '/images/dominance_elite_b08bed1c.webp',
    additional_images: ['/images/crimson_belle_elite_cbb39ef1.webp'],
    gender: 'bundle',
    is_bundle: true,
    fragrance_family: 'Curated Luxury Duo',
    sillage: 'strong',
    longevity: '10+ Hours',
    in_stock: true,
    stock: 25,
    description: 'An exclusive luxury fragrance pairing from our signature collection at privileged bundle savings.',
    occasion: ['anniversary', 'wedding', 'gift_set', 'evening']
  }
];

let cachedProducts: Product[] | null = null;
let lastCacheTime = 0;
const CACHE_TTL = 1000 * 5; // 5 seconds cache for snappy responsiveness
const CATALOG_VERSION_KEY = "ae_catalog_updated_at";
const CATALOG_BROADCAST_CHANNEL = "amour-essence-catalog";

const FAMILY_RULES: Record<string, { familyKeywords: string[]; noteKeywords?: string[] }> = {
  "woody spicy": {
    familyKeywords: ["woody", "spicy", "earthy"],
  },
  "fresh citrus": {
    familyKeywords: ["fresh", "citrus", "aquatic"],
  },
  "oriental woody": {
    familyKeywords: ["oriental", "warm", "amber", "earthy"],
  },
  "floral fruity": {
    familyKeywords: ["floral"],
    noteKeywords: ["rose", "jasmine", "gardenia", "pear", "berry", "berries", "fruity", "orange blossom", "white florals"],
  },
  "oriental gourmand": {
    familyKeywords: ["gourmand", "sweet"],
    noteKeywords: ["caramel", "honeyed", "beeswax", "praline", "creamy sweet"],
  },
};

function matchesFragranceFamily(product: Product, familyParam?: string): boolean {
  if (!familyParam) return true;
  const rawQuery = familyParam.trim().toLowerCase();
  if (!rawQuery) return true;

  const isBundle = (product.gender || "").toLowerCase() === "bundle" || product.is_bundle === true;
  if (isBundle) return false;

  const familyText = (product.fragrance_family || "").toLowerCase();
  const allNotesText = [
    ...(product.top_notes || []),
    ...(product.heart_notes || []),
    ...(product.base_notes || []),
    product.fragrance_personality || "",
  ]
    .join(" ")
    .toLowerCase();

  // Direct exact or substring match on fragrance_family
  if (familyText.includes(rawQuery)) return true;

  const rule = FAMILY_RULES[rawQuery];
  if (rule) {
    // For "floral fruity" ("Floral & Sweet"), exclude dark masculine florals like Ashborne unless fruity/sweet/fresh/rose
    if (rawQuery === "floral fruity") {
      const hasFloral = familyText.includes("floral") || familyText.includes("rose");
      const isFruityOrSweetOrFresh =
        familyText.includes("fruity") ||
        familyText.includes("sweet") ||
        familyText.includes("fresh") ||
        familyText.includes("rose");
      return hasFloral && isFruityOrSweetOrFresh;
    }

    const familyHit = rule.familyKeywords.some((kw) => familyText.includes(kw));
    if (familyHit) return true;

    if (rule.noteKeywords) {
      return rule.noteKeywords.some((kw) => allNotesText.includes(kw));
    }
    return false;
  }

  // Fallback token matching for any custom family query (e.g. "amber", "musky", "rose")
  const tokens = rawQuery.split(/[\s,·•/&]+/).filter((t) => t.length > 2);
  if (tokens.length === 0) return true;
  return tokens.some((tok) => familyText.includes(tok) || allNotesText.includes(tok));
}

export function subscribeToCatalogUpdates(onUpdate: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleCustomEvent = () => onUpdate();
  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === CATALOG_VERSION_KEY) {
      cachedProducts = null;
      lastCacheTime = 0;
      onUpdate();
    }
  };

  window.addEventListener("amour-essence-products-updated", handleCustomEvent);
  window.addEventListener("storage", handleStorageEvent);

  let channel: BroadcastChannel | null = null;
  try {
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(CATALOG_BROADCAST_CHANNEL);
      channel.onmessage = (msg) => {
        if (msg?.data?.type === "products-updated") {
          cachedProducts = null;
          lastCacheTime = 0;
          onUpdate();
        }
      };
    }
  } catch {}

  return () => {
    window.removeEventListener("amour-essence-products-updated", handleCustomEvent);
    window.removeEventListener("storage", handleStorageEvent);
    try {
      channel?.close();
    } catch {}
  };
}

export function invalidateProductCache() {
  cachedProducts = null;
  lastCacheTime = 0;
  if (typeof window !== "undefined") {
    const nowTs = String(Date.now());
    window.dispatchEvent(new CustomEvent("amour-essence-products-updated"));
    try {
      localStorage.setItem(CATALOG_VERSION_KEY, nowTs);
    } catch {}
    try {
      if ("BroadcastChannel" in window) {
        const ch = new BroadcastChannel(CATALOG_BROADCAST_CHANNEL);
        ch.postMessage({ type: "products-updated", ts: nowTs });
        ch.close();
      }
    } catch {}
  }
}

/**
 * Permanently deletes a product with 0ms optimistic cache update and cloud persistence
 */
export async function deleteProduct(id: string, slug?: string, name?: string): Promise<boolean> {
  // 1. Immediately record in localStorage so it never resurrects from fallbacks
  if (typeof window !== "undefined") {
    try {
      const stored = JSON.parse(localStorage.getItem("ae_deleted_product_ids") || "[]");
      const set = new Set(Array.isArray(stored) ? stored : []);
      set.add(id);
      if (slug) set.add(slug);
      localStorage.setItem("ae_deleted_product_ids", JSON.stringify(Array.from(set)));
    } catch {}
  }

  // 2. Immediately purge from in-memory client cache
  if (cachedProducts) {
    cachedProducts = cachedProducts.filter(p => p.id !== id && (!slug || p.slug !== slug));
  }
  invalidateProductCache();

  // 3. Delete from Firestore & register in deleted_products
  try {
    await deleteDoc(doc(db, "products", id));
  } catch (err) {
    console.warn("Client deleteDoc error, server will handle:", err);
  }

  try {
    await setDoc(doc(db, "deleted_products", id), {
      id,
      slug: slug || id,
      name: name || "",
      deleted_at: Date.now()
    }, { merge: true });
  } catch (err) {
    console.warn("Could not record in deleted_products:", err);
  }

  // 4. Background server sync
  try {
    const { getAdminAuthHeaders } = await import("@/lib/auth/adminAuth");
    fetch("/api/products/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAdminAuthHeaders()
      },
      body: JSON.stringify({ id, slug })
    }).catch(console.error);
  } catch {}

  return true;
}

export async function getProducts(
  params: { gender?: string; family?: string; minPrice?: string; maxPrice?: string; sort?: string; search?: string } = {},
  forceRefresh = false
): Promise<Product[]> {
  try {
    const now = Date.now();
    let externalUpdatedAfterCache = false;
    if (typeof window !== "undefined" && lastCacheTime > 0) {
      try {
        const extTs = Number(localStorage.getItem(CATALOG_VERSION_KEY) || "0");
        if (extTs > lastCacheTime) {
          externalUpdatedAfterCache = true;
        }
      } catch {}
    }

    let baseProducts: Product[];

    if (!forceRefresh && !externalUpdatedAfterCache && cachedProducts && (now - lastCacheTime < CACHE_TTL)) {
      baseProducts = [...cachedProducts];
    } else {
      let data: Product[] = [];
      let fetchedFromServer = false;

      // 1. Try fast local /api/products endpoint first (bypass cache when invalidated or forced)
      if (typeof window !== "undefined") {
        try {
          const shouldBypassServerCache = forceRefresh || externalUpdatedAfterCache || lastCacheTime === 0;
          const apiUrl = shouldBypassServerCache
            ? `/api/products?fresh=1&t=${now}`
            : `/api/products?t=${now}`;
          const apiRes = await fetch(apiUrl, { cache: "no-store" });
          if (apiRes.ok) {
            const json = await apiRes.json();
            if (json && Array.isArray(json.products) && json.products.length > 0) {
              data = json.products;
              fetchedFromServer = true;
            }
          }
        } catch (_) {
          // Ignore network error and fall back to Firestore
        }
      }

      // 2. If server API not reached, query Firestore
      if (!fetchedFromServer) {
        try {
          const fetchPromise = getDocs(collection(db, "products"));
          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Firestore fetch timeout")), 3000)
          );
          const snap = await Promise.race([fetchPromise, timeoutPromise]);
          if (!snap.empty) {
            snap.forEach(d => {
              const raw = d.data();
              const productStock = typeof raw.stock === 'number' ? raw.stock : (raw.in_stock ? 25 : 0);
              data.push({ 
                id: d.id, 
                ...raw,
                stock: productStock,
                in_stock: productStock > 0 && raw.in_stock !== false
              } as Product);
            });
          }
        } catch (dbErr) {
          console.warn("Could not fetch products from Firestore, using fallbacks:", dbErr);
        }
      }

      // Collect deleted product IDs from localStorage (and Firestore only if server API wasn't reached)
      const deletedIds = new Set<string>();
      if (typeof window !== "undefined") {
        try {
          const localDel = JSON.parse(localStorage.getItem("ae_deleted_product_ids") || "[]");
          if (Array.isArray(localDel)) localDel.forEach((item: string) => deletedIds.add(item));
        } catch {}
      }
      if (!fetchedFromServer) {
        try {
          const delFetchPromise = getDocs(collection(db, "deleted_products"));
          const delTimeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("deleted_products fetch timeout")), 2500)
          );
          const delSnap = await Promise.race([delFetchPromise, delTimeoutPromise]);
          delSnap.forEach(d => {
            deletedIds.add(d.id);
            const val = d.data();
            if (val.slug) deletedIds.add(val.slug);
          });
        } catch {}
      }

      if (data.length === 0) {
        data = [...FALLBACK_PRODUCTS];
      }

      // Filter out any deleted products & sanitize broken blob URLs
      data = data
        .filter(p => !deletedIds.has(p.id) && !deletedIds.has(p.slug) && (p as any).is_deleted !== true)
        .map(sanitizeProductImages);

      cachedProducts = data;
      lastCacheTime = now;
      baseProducts = [...data];
    }

    let data = [...baseProducts];
    
    if (params.search) {
      try {
        const response = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: params.search, products: data })
        });
        
        if (response.ok) {
          const { matchedIds } = await response.json();
          if (Array.isArray(matchedIds)) {
            data = data.filter(p => matchedIds.includes(p.id));
          }
        } else {
          // Fallback to basic search if API fails
          const q = params.search.toLowerCase();
          data = data.filter(p => 
            p.name?.toLowerCase().includes(q) ||
            p.fragrance_family?.toLowerCase().includes(q) ||
            p.description?.toLowerCase().includes(q) ||
            p.gender?.toLowerCase().includes(q) ||
            p.top_notes?.some(n => n.toLowerCase().includes(q)) ||
            p.heart_notes?.some(n => n.toLowerCase().includes(q)) ||
            p.base_notes?.some(n => n.toLowerCase().includes(q))
          );
        }
      } catch (err) {
        console.error("AI search failed, falling back", err);
        const q = params.search.toLowerCase();
        data = data.filter(p => 
          p.name?.toLowerCase().includes(q) ||
          p.fragrance_family?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          p.gender?.toLowerCase().includes(q) ||
          p.top_notes?.some(n => n.toLowerCase().includes(q)) ||
          p.heart_notes?.some(n => n.toLowerCase().includes(q)) ||
          p.base_notes?.some(n => n.toLowerCase().includes(q))
        );
      }
    }

    if (params.gender) {
      const g = params.gender.toLowerCase();
      data = data.filter(p => {
        const pg = (p.gender || "").toLowerCase();
        const isBundle = pg === "bundle" || p.is_bundle === true;
        if (g === "bundle" || g === "bundles") {
          return isBundle;
        }
        if (g === "men") return (pg === "men" || pg === "unisex") && !isBundle;
        if (g === "women") return (pg === "women" || pg === "unisex") && !isBundle;
        return pg === g;
      });
    }
    if (params.family) {
      data = data.filter(p => matchesFragranceFamily(p, params.family));
    }

    // Helper to prioritize in-stock perfumes before sold-out items
    const inStockSorter = (a: Product, b: Product): number => {
      const aIn = isProductInStock(a);
      const bIn = isProductInStock(b);
      if (aIn && !bIn) return -1;
      if (!aIn && bIn) return 1;
      return 0;
    };

    if (params.sort === 'price-low') {
      data.sort((a, b) =>
        ((Number(a.price) || 0) - (Number(b.price) || 0)) ||
        inStockSorter(a, b) ||
        a.name.localeCompare(b.name)
      );
    } else if (params.sort === 'price-high') {
      data.sort((a, b) =>
        ((Number(b.price) || 0) - (Number(a.price) || 0)) ||
        inStockSorter(a, b) ||
        a.name.localeCompare(b.name)
      );
    } else {
      // In-stock perfumes first, then alphabetized
      data.sort((a, b) => inStockSorter(a, b) || a.name.localeCompare(b.name));
    }

    return data;
  } catch (e) {
    console.error("Firebase getProducts error:", e);
    return filterFallback(params);
  }
}

function filterFallback(params: { gender?: string; family?: string; minPrice?: string; maxPrice?: string; sort?: string; search?: string }): Product[] {
  let list = [...FALLBACK_PRODUCTS];

  if (params.search) {
    const q = params.search.toLowerCase();
    list = list.filter(p => 
      p.name?.toLowerCase().includes(q) ||
      p.fragrance_family?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.gender?.toLowerCase().includes(q) ||
      p.top_notes?.some(n => n.toLowerCase().includes(q)) ||
      p.heart_notes?.some(n => n.toLowerCase().includes(q)) ||
      p.base_notes?.some(n => n.toLowerCase().includes(q))
    );
  }

  if (params.gender) {
    const g = params.gender.toLowerCase();
    list = list.filter(p => {
      const pg = (p.gender || "").toLowerCase();
      const isBundle = pg === "bundle" || p.is_bundle === true;
      if (g === "bundle" || g === "bundles") {
        return isBundle;
      }
      if (g === "men") return (pg === "men" || pg === "unisex") && !isBundle;
      if (g === "women") return (pg === "women" || pg === "unisex") && !isBundle;
      return pg === g;
    });
  }
  if (params.family) {
    list = list.filter(p => matchesFragranceFamily(p, params.family));
  }

  const inStockSorter = (a: Product, b: Product): number => {
    const aIn = isProductInStock(a);
    const bIn = isProductInStock(b);
    if (aIn && !bIn) return -1;
    if (!aIn && bIn) return 1;
    return 0;
  };

  if (params.sort === 'price-low') {
    list.sort((a, b) =>
      ((Number(a.price) || 0) - (Number(b.price) || 0)) ||
      inStockSorter(a, b) ||
      a.name.localeCompare(b.name)
    );
  } else if (params.sort === 'price-high') {
    list.sort((a, b) =>
      ((Number(b.price) || 0) - (Number(a.price) || 0)) ||
      inStockSorter(a, b) ||
      a.name.localeCompare(b.name)
    );
  } else {
    list.sort((a, b) => inStockSorter(a, b) || a.name.localeCompare(b.name));
  }
  return list;
}

export async function getProductBySlug(slug: string, forceRefresh = false): Promise<Product | null> {
  try {
    // 1. Prefer cached / server-optimized catalog so inline images and blob sanitization apply
    const catalog = await getProducts({}, forceRefresh);
    const fromCatalog = catalog.find(p => p.slug === slug || p.id === slug);
    if (fromCatalog) {
      return sanitizeProductImages(fromCatalog);
    }

    // 2. Direct Firestore fallback
    const q = query(collection(db, "products"), where("slug", "==", slug), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docData = snap.docs[0];
      return sanitizeProductImages({ id: docData.id, ...docData.data() } as Product);
    }
    const match = FALLBACK_PRODUCTS.find(p => p.slug === slug);
    return match ? sanitizeProductImages(match) : null;
  } catch (e) {
    console.error("Firebase getProductBySlug error:", e);
    const match = FALLBACK_PRODUCTS.find(p => p.slug === slug);
    return match ? sanitizeProductImages(match) : null;
  }
}
