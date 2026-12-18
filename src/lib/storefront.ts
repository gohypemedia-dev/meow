/**
 * Clean Bean product data shared by the server (root layout loads it from
 * Dashboard → Products) and the client (lib/useCleanBean). CLEAN_BEAN is the
 * fallback when the product doesn't exist yet or the database can't be
 * reached.
 */
export interface CleanBeanData {
  /** Database ids, when the product comes from the database. */
  productId: string | null;
  variantId: string | null;
  slug: string;
  name: string;
  description: string;
  /** Selling price per pack. */
  price: number;
  /** MRP / compare-at price, if any. */
  compareAtPrice?: number;
  /** Subscription price per pack. */
  subscribePrice: number;
  image: string;
  /** All product photos, first one is `image`. */
  images: string[];
  currencyCode: string;
  available: boolean;
  /** Feature chips (and coupon tags, see lib/coupons). */
  tags: string[];
  /** e.g. "2.75 kg"; empty when the product has no "Net weight" detail. */
  netWeight: string;
}

export const DEFAULT_FEATURE_TAGS = [
  "Strong Clumping",
  "Low Dust",
  "Odour Control",
  "Plant-Based",
  "Flushable",
  "Light Weight",
  "Easy Scoop",
];

export const CLEAN_BEAN: CleanBeanData = {
  productId: null,
  variantId: null,
  slug: "clean-bean",
  name: "Clean Bean Tofu Litter",
  description:
    "Made with natural tofu-based ingredients, CleanBean creates a cleaner, more comfortable litter experience for your cat and a fresher home for you.",
  price: 860,
  compareAtPrice: 860,
  subscribePrice: 590,
  image: "/showcase/meow/IMG_7598.webp",
  images: ["/showcase/meow/IMG_7598.webp"],
  currencyCode: "INR",
  available: true,
  tags: DEFAULT_FEATURE_TAGS,
  netWeight: "2.75 kg",
};

/** Formats an amount in the store currency, e.g. 860 → "₹860", 19.5 → "₹19.50". */
export function formatPrice(amount: number, currencyCode = "INR"): string {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
