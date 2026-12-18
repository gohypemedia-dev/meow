import type { Metadata } from "next"

import { CheckoutPage } from "@/components/CheckoutPage"
import { CartProvider } from "@/lib/cart-context"

export const metadata: Metadata = {
  title: "Checkout | Meowganics",
  description: "Complete your Meowganics order. Enter your shipping details and payment information.",
}

// TODO: this checkout (copied from the framing backend) still reads its own cart
// in lib/cart-context; connect it to the storefront cart in context/CartContext.
export default function Page() {
  return (
    <CartProvider>
      <CheckoutPage />
    </CartProvider>
  )
}
