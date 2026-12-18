import "server-only"

import { revalidatePath, updateTag } from "next/cache"

/**
 * Cache tag on the storefront data every page's root layout reads (product,
 * cart coupons, website content). Those reads are cached across requests so
 * pages don't wait on the database; saves in the dashboard call
 * refreshStorefront() to show the change right away.
 */
export const STOREFRONT_CACHE_TAG = "storefront"

/** Cache lifetime safety net for changes made outside the dashboard (stock moved by orders). */
export const STOREFRONT_CACHE_SECONDS = 600

/** Server Actions only: expires the cached storefront data and the root layout. */
export function refreshStorefront() {
  updateTag(STOREFRONT_CACHE_TAG)
  revalidatePath("/", "layout")
}
