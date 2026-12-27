// Pricing and Discount Helper for AmourEssence Flash Sale (25% OFF)

export const DISCOUNT_PERCENT = 25; // 25% OFF

export interface ProductPricing {
  originalPrice: number;
  discountedPrice: number;
  savings: number;
  discountPercent: number;
  formattedOriginal: string;
  formattedDiscounted: string;
}

/**
 * Calculates the discounted price (25% off rounded to whole PKR)
 */
export function calculatePricing(basePrice: number): ProductPricing {
  const originalPrice = Math.round(basePrice);
  const discountedPrice = Math.round(originalPrice * (1 - DISCOUNT_PERCENT / 100));
  const savings = originalPrice - discountedPrice;

  return {
    originalPrice,
    discountedPrice,
    savings,
    discountPercent: DISCOUNT_PERCENT,
    formattedOriginal: new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      maximumFractionDigits: 0
    }).format(originalPrice),
    formattedDiscounted: new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      maximumFractionDigits: 0
    }).format(discountedPrice),
  };
}
