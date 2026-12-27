import { db } from "@/lib/firebase/client";
import { collection, doc, getDocs, setDoc, getDoc } from "firebase/firestore";

export interface HomepageCategory {
  id: "men" | "women" | "bundle" | "unisex";
  title: string;
  subtitle: string;
  tag: string;
  description: string;
  image: string;
  href: string;
  accords: string[];
  updated_at?: string;
}

export const DEFAULT_HOMEPAGE_CATEGORIES: HomepageCategory[] = [
  {
    id: "men",
    title: "Pour Homme",
    subtitle: "Men's Reserve",
    description: "Commanding woody, smoky, and invigorating citrus accords engineered for undeniable presence.",
    href: "/shop?gender=men",
    image: "/alpha-rush-cinematic.jpg",
    accords: ["Smoked Cedar", "Royal Oud", "Crisp Grapefruit"],
    tag: "Woody · Citrus",
  },
  {
    id: "women",
    title: "Pour Femme",
    subtitle: "Women's Allure",
    description: "Velvety florals, dark luscious berries, and intoxicating vanilla gourmand leaving a sensual wake.",
    href: "/shop?gender=women",
    image: "/velora-1.jpg",
    accords: ["Damask Rose", "Bitter Almond", "Bourbon Vanilla"],
    tag: "Floral · Velvet",
  },
  {
    id: "bundle",
    title: "Bundles & Sets",
    subtitle: "Fragrance Wardrobe",
    description: "Exclusive luxury pairs and collector gift sets at privileged savings with velvet gift cases.",
    href: "/shop?gender=bundle",
    image: "/velora-2.jpg",
    accords: ["Luxury Fragrance Duo", "Curated Gift Sets"],
    tag: "Bundle Savings",
  },
  {
    id: "unisex",
    title: "Unisex Extrait",
    subtitle: "Genderless Scent",
    description: "Opulent compositions crafted from rare natural resins and exotic botanicals for your skin chemistry.",
    href: "/shop?gender=unisex",
    image: "/ashborne-single.jpg",
    accords: ["Cardamom", "Incense", "Tonka Bean"],
    tag: "Artisanal",
  },
];

const STORAGE_KEY = "amour_essence_homepage_categories";

export async function getHomepageCategories(): Promise<HomepageCategory[]> {
  // 1. Try Firestore
  try {
    if (typeof window !== "undefined" && db) {
      const colRef = collection(db, "homepage_categories");
      const fetchPromise = getDocs(colRef);
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Categories fetch timeout")), 3000)
      );
      const snap = await Promise.race([fetchPromise, timeoutPromise]);
      if (!snap.empty) {
        const remoteList: HomepageCategory[] = [];
        snap.forEach((d) => {
          remoteList.push(d.data() as HomepageCategory);
        });

        // Ensure all 4 categories exist, filling missing from defaults
        const merged = DEFAULT_HOMEPAGE_CATEGORIES.map((def) => {
          const found = remoteList.find((r) => r.id === def.id);
          return found || def;
        });

        // Cache in localStorage
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch (_) {}

        return merged;
      }
    }
  } catch (err) {
    console.warn("Firestore categories load fallback:", err);
  }

  // 2. Fallback to localStorage
  if (typeof window !== "undefined") {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return DEFAULT_HOMEPAGE_CATEGORIES.map((def) => {
            const found = parsed.find((r: HomepageCategory) => r.id === def.id);
            return found || def;
          });
        }
      }
    } catch (_) {}
  }

  // 3. Fallback to defaults
  return DEFAULT_HOMEPAGE_CATEGORIES;
}

export async function saveHomepageCategory(cat: HomepageCategory): Promise<void> {
  // 1. Update localStorage immediately (0ms UI latency)
  if (typeof window !== "undefined") {
    try {
      const current = await getHomepageCategories();
      const updated = current.map((c) => (c.id === cat.id ? { ...cat, updated_at: new Date().toISOString() } : c));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("amour-essence-categories-updated", { detail: updated }));
    } catch (_) {}
  }

  // 2. Persist to Firestore
  try {
    if (db) {
      const docRef = doc(db, "homepage_categories", cat.id);
      await setDoc(docRef, {
        ...cat,
        updated_at: new Date().toISOString(),
      }, { merge: true });
    }
  } catch (err) {
    console.error("Error saving homepage category to Firestore:", err);
  }
}

export async function saveAllHomepageCategories(cats: HomepageCategory[]): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cats));
      window.dispatchEvent(new CustomEvent("amour-essence-categories-updated", { detail: cats }));
    } catch (_) {}
  }

  for (const cat of cats) {
    await saveHomepageCategory(cat);
  }
}
