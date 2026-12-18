/**
 * Coupons shown in the cart. They come from Dashboard → Discounts (active
 * discount codes, see lib/server/dal/storefront.ts) and are passed to the
 * client through <StorefrontProvider>.
 */
export interface AvailableCoupon {
  code: string;
  title: string;
  description?: string;
  /** Fixed amount off, in rupees. */
  discountAmount?: number;
  /** Percentage off (0–100). */
  discountPercent?: number;
  /** Minimum cart subtotal, in rupees. */
  minOrder?: number;
}

/** Rupees a coupon takes off a subtotal (never more than the subtotal). */
export function couponDiscount(coupon: AvailableCoupon, subtotal: number): number {
  if (coupon.minOrder && subtotal < coupon.minOrder) return 0;
  const raw = coupon.discountPercent
    ? Math.round((subtotal * coupon.discountPercent) / 100)
    : coupon.discountAmount ?? 0;
  return Math.max(0, Math.min(raw, subtotal));
}

/**
 * Product tags that look like coupon codes ("SAVE50", "coupon:MEOW40") are
 * not feature chips; this keeps them out of the feature list.
 */
export function isCouponTag(tag: string): boolean {
  if (!tag) return false;
  const trimmed = tag.trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("coupon:") || lower.startsWith("discount:") || lower.startsWith("code:")) return true;
  return /^[A-Z0-9_-]{4,24}$/.test(trimmed) && (/[0-9]/.test(trimmed) || /COUPON|DISCOUNT|SAVE|OFF/.test(trimmed));
}
