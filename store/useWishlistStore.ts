import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product } from '@/lib/supabase/products';

export interface WishlistItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  image_url?: string;
  gender?: string;
  fragrance_family?: string;
  in_stock?: boolean;
  addedAt: number;
}

interface WishlistState {
  items: WishlistItem[];
  addItem: (product: Product | WishlistItem) => void;
  removeItem: (id: string) => void;
  toggleItem: (product: Product | WishlistItem) => void;
  isInWishlist: (id: string) => boolean;
  clearWishlist: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (product) => {
        const currentItems = get().items;
        if (!currentItems.some((item) => item.id === product.id)) {
          const newItem: WishlistItem = {
            id: product.id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            image_url: product.image_url,
            gender: product.gender,
            fragrance_family: product.fragrance_family,
            in_stock: product.in_stock ?? true,
            addedAt: Date.now(),
          };
          set({ items: [newItem, ...currentItems] });
        }
      },
      removeItem: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) });
      },
      toggleItem: (product) => {
        const exists = get().items.some((item) => item.id === product.id);
        if (exists) {
          get().removeItem(product.id);
        } else {
          get().addItem(product);
        }
      },
      isInWishlist: (id) => {
        return get().items.some((item) => item.id === id);
      },
      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'amour-essence-wishlist',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
