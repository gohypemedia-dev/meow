import { z } from "zod"
import { preferOptimizedImage } from "@/lib/optimized-images"

/**
 * Editable storefront pages. Each page is a list of sections; each section
 * has text/image fields and, when `hideable`, a show/hide switch. The admin
 * form (Dashboard → Website content) is generated from these definitions, and
 * only the values that were edited are stored: anything missing falls back to
 * the default here. To make more copy editable, add a field below and read it
 * with `page.text(section, field)` in the component.
 *
 * Product name, price, MRP, description, photo, feature tags and net weight
 * are not here: they come from the product in Dashboard → Products.
 */
export type FieldDef = {
  id: string
  label: string
  kind: "text" | "textarea" | "image"
  default: string
  hint?: string
}

export type SectionDef = {
  id: string
  label: string
  hint?: string
  /** Can be switched off in the admin. Required sections (forms) can't. */
  hideable: boolean
  fields: FieldDef[]
}

export type PageDef = { label: string; description: string; sections: SectionDef[] }

const text = (id: string, label: string, value: string, hint?: string): FieldDef => ({ id, label, kind: "text", default: value, hint })
const area = (id: string, label: string, value: string, hint?: string): FieldDef => ({ id, label, kind: "textarea", default: value, hint })
const image = (id: string, label: string, value: string, hint?: string): FieldDef => ({ id, label, kind: "image", default: value, hint })

const PRODUCT_IMAGE = "/showcase/meow/IMG_7598.webp"

export const PAGE_DEFS = {
  homePage: {
    label: "Home page",
    description: "The scrolling home page (/). Product name, price, description and tags come from Dashboard → Products.",
    sections: [
      { id: "header", label: "Top bar", hideable: false, fields: [
        text("shopButton", "Shop button", "Shop Litter"),
      ] },
      { id: "hero", label: "Hero product bag", hint: "The bag next to the cat on the first screen.", hideable: false, fields: [
        image("bag", "Bag image", "/product-bag.webp", "Transparent PNG, 1086 × 1448 px, so it lines up with the cat artwork."),
        text("bagAlt", "Image description (alt text)", "Clean Bean Product Bag"),
        text("scrollMobile", "Scroll hint (phones)", "Scroll to explore"),
        text("scrollDesktop", "Scroll hint (tablets and laptops)", "Scroll down to explore collection"),
      ] },
      { id: "slide1", label: "Carousel slide 1: Clean Bean", hint: "Opens into the product details card.", hideable: false, fields: [
        image("image", "Slide photo", "", "Leave empty to use the product's first photo. Portrait, about 1200 × 1500 px."),
        text("label", "Slide name", "Original Unscented", "Used as the photo's alt text and the cart item's scent."),
        text("detailsTitle", "Details card title", "CLEAN BEAN"),
        text("addButton", "Add to cart button", "Add to Cart"),
        text("addedText", "Text after adding", "Added! 🐾"),
      ] },
      { id: "slide2", label: "Carousel slide 2: Coming soon", hint: "Switch off to show only the Clean Bean slide.", hideable: true, fields: [
        image("image", "Slide photo", "/showcase/meow/IMG_7614.webp", "Portrait, about 1200 × 1500 px."),
        text("label", "Slide name", "Cat Insurance Poster", "Used as the photo's alt text."),
        text("badge", "Badge", "Coming Soon"),
      ] },
    ],
  },
  offerBanner: {
    label: "Offer banner",
    description: "The “Limited offer” card on the first screen of the home page. Tapping it adds the bundle to the cart.",
    sections: [
      { id: "banner", label: "Banner", hint: "Switch off to hide the banner.", hideable: true, fields: [
        text("eyebrow", "Small heading", "LIMITED OFFER"),
        text("headline", "Headline", "BUY 2 AT"),
        text("price", "Offer price (₹)", "999", "Numbers only. This is what the cart charges."),
        text("compareAt", "Normal price (₹)", "1720", "Numbers only. The “SAVE ₹…” line is worked out from the two prices."),
        text("footer1", "Bottom line, left", "2 PACKS"),
        text("footer2", "Bottom line, middle", "GREAT VALUE"),
        text("footer3", "Bottom line, right", "HASSLE FREE"),
      ] },
      { id: "cart", label: "Cart item", hint: "How the bundle appears in the cart.", hideable: false, fields: [
        text("name", "Item name", "Clean Bean Tofu Cat Litter (Buy 2 Bundle)"),
        text("size", "Pack description", "2 × (6+1)L Extra Free Packs"),
        text("volume", "Volume", "14L"),
        image("image", "Cart image", "", "Leave empty to use the product's first photo."),
      ] },
    ],
  },
  productPage: {
    label: "Product page",
    description: "The /product page. Name, price, MRP, description, photo and net weight come from Dashboard → Products.",
    sections: [
      { id: "main", label: "Buttons and links", hideable: false, fields: [
        text("backLink", "Back link (top)", "Back to Experience"),
        text("addButton", "Add to cart button", "Add to Cart"),
        text("addedText", "Text after adding", "Added to Cart! 🐾"),
        text("returnHome", "Back link (bottom)", "Return Home"),
      ] },
      { id: "cart", label: "Cart item", hideable: false, fields: [
        text("scent", "Scent", "Original Unscented"),
        text("size", "Pack description", "Standard Pack"),
        text("volume", "Volume", "6L / Single"),
      ] },
    ],
  },
  cartDrawer: {
    label: "Cart",
    description: "The slide-out cart. Coupons listed in it come from Dashboard → Discounts (active discount codes).",
    sections: [
      { id: "product", label: "Product header", hideable: false, fields: [
        text("badge", "Badge", "100% Organic Tofu"),
        text("title", "Title", "Clean Bean"),
        text("size", "Pack description", "7L Extra Free Pack"),
        text("volume", "Volume", "7L"),
      ] },
      { id: "coupons", label: "Coupons", hint: "Hidden automatically when there are no active discount codes.", hideable: true, fields: [
        text("heading", "Coupon list heading", "Coupons & Offers"),
        text("placeholder", "Code box placeholder", "Enter coupon code"),
      ] },
      { id: "checkout", label: "Checkout button", hideable: false, fields: [
        text("button", "Button", "Checkout"),
        text("comingSoon", "Message while online checkout is off", "Checkout is coming soon. Please check back shortly!"),
      ] },
    ],
  },
  contactPage: {
    label: "Contact page",
    description: "The /contact-us page.",
    sections: [
      { id: "intro", label: "Heading", hideable: false, fields: [
        text("heading", "Heading", "Contact Us"),
        area("text", "Intro text", "Have questions about Clean Bean Tofu Cat Litter, your order, or subscriptions? Reach out to us directly through email, phone, or WhatsApp."),
      ] },
      { id: "email", label: "Email", hideable: true, fields: [
        text("address", "Email address", "meowganics@gmail.com"),
        text("note", "Note", "We typically respond within a few hours."),
      ] },
      { id: "phone", label: "Phone & WhatsApp", hideable: true, fields: [
        text("number", "Phone number", "+91 98639 07908", "Shown as written. Calls and WhatsApp use the digits."),
        text("note", "Note", "Call us or chat with our team on WhatsApp."),
      ] },
      { id: "hours", label: "Support hours", hideable: true, fields: [
        text("heading", "Heading", "Customer Support Hours"),
        text("hours", "Hours", "Monday through Saturday: 9:00 AM – 7:00 PM IST"),
        text("note", "Note", "For returns or refunds, please reach out via email with your order number."),
      ] },
    ],
  },
  loginPage: {
    label: "Login page",
    description: "The /login page.",
    sections: [
      { id: "image", label: "Side image", hint: "Left half on laptops and desktops; hidden on phones.", hideable: true, fields: [
        image("src", "Image", PRODUCT_IMAGE, "About 1440 × 1800 px (portrait)."),
        text("alt", "Image description (alt text)", "Clean Bean tofu cat litter"),
      ] },
      { id: "intro", label: "Heading", hideable: false, fields: [
        text("heading", "Heading", "Log in"),
        area("text", "Intro text", "Track your orders and manage your deliveries."),
      ] },
      { id: "email", label: "Email & password login", hint: "Keep this on unless another login method is working.", hideable: true, fields: [
        text("button", "Button", "Log in"),
      ] },
      { id: "terms", label: "Terms note", hideable: true, fields: [
        text("text", "Text before the links", "By proceeding, you agree to our", "Followed by the T&C and Privacy Policy links."),
      ] },
      { id: "social", label: "Google login", hideable: true, fields: [
        text("google", "Google button", "Continue with Google"),
      ] },
      { id: "signup", label: "Create-account link", hideable: true, fields: [
        text("text", "Text", "New to Meowganics?"),
        text("link", "Link", "Create account"),
      ] },
    ],
  },
  signupPage: {
    label: "Sign-up page",
    description: "The /signin (create account) page.",
    sections: [
      { id: "image", label: "Side image", hint: "Left half on laptops and desktops; hidden on phones.", hideable: true, fields: [
        image("src", "Image", PRODUCT_IMAGE, "About 1440 × 1800 px (portrait)."),
        text("alt", "Image description (alt text)", "Clean Bean tofu cat litter"),
      ] },
      { id: "intro", label: "Heading", hideable: false, fields: [
        text("heading", "Heading", "Create your account"),
        area("text", "Intro text", "Follow your orders, manage your litter deliveries, and hear about Clean Bean offers first."),
      ] },
      { id: "form", label: "Form", hideable: false, fields: [
        text("button", "Button", "Create account"),
      ] },
      { id: "terms", label: "Terms note", hideable: true, fields: [
        text("text", "Text before the links", "By creating an account, you agree to our", "Followed by the Terms & Conditions and Privacy Policy links."),
        area("after", "Text after the links", "You also consent to receive marketing and promotional communications from Meowganics. You may unsubscribe at any time."),
      ] },
      { id: "login", label: "Log-in link", hideable: true, fields: [
        text("text", "Text", "Already have an account?"),
        text("link", "Link", "Log in"),
      ] },
    ],
  },
  checkoutPage: {
    label: "Checkout",
    description: "The /checkout page. The form fields themselves stay fixed so orders always have what they need.",
    sections: [
      { id: "help", label: "“Need help?” link", hideable: true, fields: [
        text("text", "Text", "Need help?"),
        text("link", "Link text", "Email us"),
        text("email", "Email address", "meowganics@gmail.com"),
      ] },
      { id: "express", label: "Express checkout buttons", hideable: true, fields: [
        text("heading", "Heading", "Express Checkout"),
      ] },
      { id: "contact", label: "Email step", hideable: false, fields: [
        text("heading", "Heading", "Email Address"),
        text("newsletter", "Newsletter tick-box", "I would like to receive updates on the latest products and promotions"),
      ] },
      { id: "shipping", label: "Address step", hideable: false, fields: [
        text("heading", "Heading", "Shipping To"),
        text("note", "Note", "Sorry we cannot ship to P.O. Boxes."),
      ] },
      { id: "gift", label: "Gift note option", hideable: true, fields: [
        text("label", "Tick-box label", "Add a free gift note"),
      ] },
      { id: "method", label: "Shipping method step", hideable: false, fields: [
        text("heading", "Heading", "Shipping Method"),
        text("note", "Note under the heading", "Shipping options may update once an address is entered."),
        area("info", "Information box", "Orders placed by 12:00 pm IST Monday-Friday usually process the same day.\nShipping price may update once the address is entered.", "One per line."),
        text("continue", "Continue button", "Continue to Payment"),
      ] },
      { id: "payment", label: "Payment step", hideable: false, fields: [
        text("heading", "Heading", "Payment"),
        text("text", "Text", "All transactions are encrypted and secure."),
      ] },
      { id: "promo", label: "Promo code box", hideable: true, fields: [
        text("label", "Label", "Have a promo code?"),
      ] },
      { id: "installments", label: "“4 payments of …” line", hint: "No instalment option is connected; hide this unless there is one.", hideable: true, fields: [] },
      { id: "trust", label: "Trust lines", hideable: true, fields: [
        area("lines", "Lines", "Encrypted 256-bit Secure Checkout\n100% organic, flushable tofu litter\nSealed, moisture-proof packaging", "One per line. The first gets a lock icon."),
      ] },
      { id: "thankYou", label: "Order confirmation", hideable: false, fields: [
        text("heading", "Heading", "Thank You For Your Order"),
        text("text", "Text before the email address", "A confirmation receipt and tracking updates have been dispatched to"),
      ] },
      { id: "footerLinks", label: "Policy links at the bottom", hideable: true, fields: [
        text("returns", "Text before the Return Policy link", "30-day satisfaction guarantee", "Make sure this matches the real returns policy."),
      ] },
    ],
  },
  trackOrderPage: {
    label: "Track order",
    description: "The /track-order page.",
    sections: [
      { id: "intro", label: "Heading", hideable: false, fields: [
        text("heading", "Heading", "Track your order"),
        text("text", "Text", "Enter your details below to view your order status"),
        text("button", "Button", "Check order status"),
      ] },
      { id: "signIn", label: "“Have an account” panel", hideable: true, fields: [
        text("heading", "Heading", "Have an account?"),
        text("text", "Text", "Log in to see all your orders and their status in one place."),
      ] },
    ],
  },
} satisfies Record<string, PageDef>

export type PageKey = keyof typeof PAGE_DEFS
export const PAGE_KEYS = Object.keys(PAGE_DEFS) as PageKey[]

/** What's stored: only edited values; everything else uses the defaults above. */
export type StoredPageContent = {
  sections: Record<string, { visible?: boolean; fields?: Record<string, string> }>
}

export const storedPageContentSchema = z.object({
  sections: z
    .record(
      z.string().max(40),
      z.object({
        visible: z.boolean().optional(),
        fields: z.record(z.string().max(40), z.string().max(4000)).optional(),
      }),
    )
    .default({}),
})

export const EMPTY_PAGE_CONTENT: StoredPageContent = { sections: {} }

const isImagePath = (v: string) => v.startsWith("/") || /^https?:\/\//.test(v)

/** Read helpers for a page: stored value, else the default. */
export function resolvePage(key: PageKey, stored: StoredPageContent | undefined) {
  const def: PageDef = PAGE_DEFS[key]
  const sections = stored?.sections ?? {}
  const fieldDef = (sectionId: string, fieldId: string) =>
    def.sections.find((s) => s.id === sectionId)?.fields.find((f) => f.id === fieldId)

  return {
    /** Hideable sections can be switched off; others are always shown. */
    show(sectionId: string) {
      const section = def.sections.find((s) => s.id === sectionId)
      if (!section?.hideable) return true
      return sections[sectionId]?.visible !== false
    },
    text(sectionId: string, fieldId: string) {
      const f = fieldDef(sectionId, fieldId)
      const value = sections[sectionId]?.fields?.[fieldId]
      if (value === undefined) return f?.default ?? ""
      // An image field cleared or mistyped falls back to the default image.
      if (f?.kind === "image" && !isImagePath(value.trim())) return f.default
      return f?.kind === "image" ? preferOptimizedImage(value.trim()) : value
    },
    lines(sectionId: string, fieldId: string) {
      return this.text(sectionId, fieldId).split("\n").map((l) => l.trim()).filter(Boolean)
    },
    /** A numeric field (prices): the stored number, else the default's. */
    number(sectionId: string, fieldId: string) {
      const parse = (v: string | undefined) => {
        const n = Number(String(v ?? "").replace(/[^0-9.]/g, ""))
        return Number.isFinite(n) && n > 0 ? n : null
      }
      return parse(this.text(sectionId, fieldId)) ?? parse(fieldDef(sectionId, fieldId)?.default) ?? 0
    },
  }
}

export type ResolvedPage = ReturnType<typeof resolvePage>
