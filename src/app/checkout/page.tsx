import type { Metadata } from "next"

import StorefrontCheckout from "@/components/checkout/StorefrontCheckout"
import { getRazorpayEnv } from "@/lib/server/env"

export const metadata: Metadata = {
  title: "Checkout | Meowganics",
  description: "Complete your Meowganics order: delivery details and payment.",
}

/**
 * Reads the storefront cart (context/CartContext) from the root layout. Online
 * payment is offered only when Razorpay keys are set; otherwise cash on delivery.
 * The page stays static (no per-visit server work), so it costs nothing to serve.
 */
export default function CheckoutRoute() {
  let onlinePaymentEnabled = false
  try {
    const env = getRazorpayEnv()
    onlinePaymentEnabled = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET)
  } catch {
    onlinePaymentEnabled = false
  }
  return <StorefrontCheckout onlinePaymentEnabled={onlinePaymentEnabled} />
}
