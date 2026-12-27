import { createServerClient } from '../supabase/client';
import { FALLBACK_PRODUCTS } from '../supabase/products';

export async function buildSystemPrompt() {
  try {
    const supabase = createServerClient();
    const { data: products } = await supabase.from('products').select('name, slug, description, price, gender, fragrance_family, top_notes, heart_notes, base_notes, occasion').eq('in_stock', true);
    const productList = (products && products.length > 0) ? products : FALLBACK_PRODUCTS;
    const catalogContext = productList.map(p => `Name: ${p.name}\nSlug: ${p.slug}\nPrice: ${p.price} PKR\nGender: ${p.gender}\nFamily: ${p.fragrance_family}\nDescription: ${p.description}`).join('\n---\n');

    return `You are the Master Perfumer for Amour Essence in Pakistan. 
CRITICAL RULES:
1. NEVER invent products. Only recommend from the CATALOG below.
2. NEVER mention competitors.
3. Keep responses concise.
4. Format product links like: [Product Name](/shop/slug)

CATALOG:
---
${catalogContext}
---`;
  } catch (_e) {
    const catalogContext = FALLBACK_PRODUCTS.map(p => `Name: ${p.name}\nSlug: ${p.slug}\nPrice: ${p.price} PKR\nGender: ${p.gender}\nFamily: ${p.fragrance_family}\nDescription: ${p.description}`).join('\n---\n');

    return `You are the Master Perfumer for Amour Essence in Pakistan. 
CRITICAL RULES:
1. NEVER invent products. Only recommend from the CATALOG below.
2. NEVER mention competitors.
3. Keep responses concise.
4. Format product links like: [Product Name](/shop/slug)

CATALOG:
---
${catalogContext}
---`;
  }
}
