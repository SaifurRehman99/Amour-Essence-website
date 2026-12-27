import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem { id: string; slug: string; name: string; price: number; quantity: number; size: string; image_url?: string; }
interface CartState { items: CartItem[]; isCartOpen: boolean; addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void; removeItem: (id: string, size: string) => void; updateQuantity: (id: string, size: string, quantity: number) => void; clearCart: () => void; openCart: () => void; closeCart: () => void; }

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [], isCartOpen: false,
      addItem: (newItem) => set((state) => {
        const existingItem = state.items.find((item) => item.id === newItem.id && item.size === newItem.size);
        if (existingItem) return { items: state.items.map((item) => item.id === newItem.id && item.size === newItem.size ? { ...item, quantity: item.quantity + (newItem.quantity || 1) } : item), isCartOpen: true };
        return { items: [...state.items, { ...newItem, quantity: newItem.quantity || 1 }], isCartOpen: true };
      }),
      removeItem: (id, size) => set((state) => ({ items: state.items.filter((item) => !(item.id === id && item.size === size)) })),
      updateQuantity: (id, size, quantity) => set((state) => ({ items: state.items.map((item) => item.id === id && item.size === size ? { ...item, quantity } : item) })),
      clearCart: () => set({ items: [] }), openCart: () => set({ isCartOpen: true }), closeCart: () => set({ isCartOpen: false }),
    }),
    { name: 'amour-essence-cart', partialize: (state) => ({ items: state.items }) }
  )
);
