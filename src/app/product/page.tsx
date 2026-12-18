import { redirect } from "next/navigation"

/**
 * The product details live in the home page's scroll experience (the card at
 * the end of the animation). `/product` and old links to it open that card.
 */
export default function ProductPage() {
  redirect("/#product")
}
