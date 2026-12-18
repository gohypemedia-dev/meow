/** Link that opens the home page straight on the product details card. */
export const PRODUCT_DETAILS_HREF = "/#product"

/** Fired to open the product card when the home page is already showing. */
export const SHOW_PRODUCT_EVENT = "meowganics:show-product"

/**
 * Call from a click on a PRODUCT_DETAILS_HREF link: a same-page link doesn't
 * remount the home page, so tell it directly to open the card.
 */
export function showProductIfOnHome() {
  if (typeof window !== "undefined" && window.location.pathname === "/") {
    window.dispatchEvent(new Event(SHOW_PRODUCT_EVENT))
  }
}
