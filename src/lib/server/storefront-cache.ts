import "server-only"

import { revalidatePath, revalidateTag, updateTag } from "next/cache"

/**
 * Cache tag on the storefront data every page's root layout reads (product,
 * cart coupons, website content). Those reads are cached across requests so
 * pages don't wait on the database; saves in the dashboard call
 * refreshStorefront() to show the change right away.
 */
export const STOREFRONT_CACHE_TAG = "storefront"

/**
 * Safety-net lifetime only. Every change that affects the storefront refreshes
 * it on demand (dashboard saves via refreshStorefront, orders moving stock via
 * markStorefrontStale), so a long lifetime is safe and keeps Neon asleep:
 * each expiry would otherwise wake the database on the next visit.
 */
export const STOREFRONT_CACHE_SECONDS = 60 * 60 * 24

/** Server Actions only: expires the cached storefront data and the root layout. */
export function refreshStorefront() {
  updateTag(STOREFRONT_CACHE_TAG)
  revalidatePath("/", "layout")
}

/**
 * For code outside Server Actions (services, route handlers, webhooks): marks
 * the storefront stale. Visitors keep getting the cached page while a fresh
 * copy loads in the background, so this never slows anyone down.
 */
export function markStorefrontStale() {
  try {
    revalidateTag(STOREFRONT_CACHE_TAG, "max")
  } catch (error) {
    // Outside a request (scripts): nothing cached to refresh.
    console.warn("[storefront] could not mark cache stale", error)
  }
}
