export const DEFAULT_FREE_SHIPPING_THRESHOLD = 1499;
export const DEFAULT_STANDARD_SHIPPING_FEE = 99;
export const DEFAULT_SUPPORT_EMAIL = "care@sidzil.com";
export const DEFAULT_SUPPORT_PHONE = "+91 98765 43210";

export interface ShippingConfig {
  freeShippingThreshold: number;
  standardShippingFee: number;
}

export const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD,
  standardShippingFee: DEFAULT_STANDARD_SHIPPING_FEE,
};

/**
 * Calculates shipping fee consistently across cart, checkout, and order creation.
 */
export function calculateShippingFee(
  subtotal: number,
  config: ShippingConfig = DEFAULT_SHIPPING_CONFIG
): number {
  if (subtotal <= 0) {
    return 0;
  }
  const threshold = Number.isFinite(config.freeShippingThreshold)
    ? Math.max(0, config.freeShippingThreshold)
    : DEFAULT_FREE_SHIPPING_THRESHOLD;
  const standardFee = Number.isFinite(config.standardShippingFee)
    ? Math.max(0, config.standardShippingFee)
    : DEFAULT_STANDARD_SHIPPING_FEE;

  return subtotal >= threshold ? 0 : standardFee;
}
