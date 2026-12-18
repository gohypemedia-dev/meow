import { EMPTY_PAGE_CONTENT, PAGE_DEFS, PAGE_KEYS, type PageKey, type StoredPageContent } from "@/lib/page-content"

/**
 * Editable storefront content (Dashboard → Website content). The defaults
 * below are exactly what the storefront showed before it was editable, so an
 * empty `site_content` table changes nothing visually.
 *
 * Page copy (home, offer banner, product page, contact, cart…) is defined in
 * lib/page-content.ts. The three policy pages use the richer PolicyContent
 * shape below.
 */

export type PolicyBlock =
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] }

export type PolicySubsection = {
  title: string
  blocks: PolicyBlock[]
}

export type PolicySection = {
  id: string
  title: string
  navLabel: string
  blocks: PolicyBlock[]
  subsections: PolicySubsection[]
}

export type PolicyContent = {
  title: string
  /** Line under the title, e.g. "Last updated: November 2026". Hidden when empty. */
  updated: string
  metaTitle: string
  metaDescription: string
  intro: string[]
  sections: PolicySection[]
}

export type SiteContent = Record<PageKey, StoredPageContent> & {
  privacyPolicy: PolicyContent
  termsPolicy: PolicyContent
  refundPolicy: PolicyContent
}

export type SiteContentKey = keyof SiteContent

export const POLICY_KEYS = ["privacyPolicy", "termsPolicy", "refundPolicy"] as const
export type PolicyKey = (typeof POLICY_KEYS)[number]

export const SITE_CONTENT_KEYS: SiteContentKey[] = [...PAGE_KEYS, ...POLICY_KEYS]

export const SITE_CONTENT_LABELS: Record<SiteContentKey, string> = {
  ...(Object.fromEntries(PAGE_KEYS.map((key) => [key, PAGE_DEFS[key].label])) as Record<PageKey, string>),
  privacyPolicy: "Privacy policy",
  termsPolicy: "Terms & conditions",
  refundPolicy: "Return & refund policy",
}

/** Storefront URL of each policy page (used for revalidation and "View page" links). */
export const POLICY_PATHS: Record<PolicyKey, string> = {
  privacyPolicy: "/privacy-policy",
  termsPolicy: "/terms-and-conditions",
  refundPolicy: "/return-and-refund-policy",
}

const p = (text: string): PolicyBlock => ({ type: "paragraph", text })
const list = (...items: string[]): PolicyBlock => ({ type: "list", items })
const section = (id: string, title: string, ...blocks: PolicyBlock[]): PolicySection => ({
  id,
  title,
  navLabel: title,
  blocks,
  subsections: [],
})

const EMAIL_LINE = "Email: [meowganics@gmail.com](mailto:meowganics@gmail.com)"

export const DEFAULT_SITE_CONTENT: SiteContent = {
  ...(Object.fromEntries(PAGE_KEYS.map((key) => [key, EMPTY_PAGE_CONTENT])) as Record<PageKey, StoredPageContent>),
  privacyPolicy: {
    title: "Privacy Policy",
    updated: "Last updated: November 2026",
    metaTitle: "Privacy Policy | Meowganics",
    metaDescription: "Learn how Meowganics handles and protects your personal data.",
    intro: [
      "This Privacy Policy explains how Meowganics collects, uses, and protects your information when you visit our website or make a purchase.",
    ],
    sections: [
      section(
        "information-we-collect",
        "Information We Collect",
        p("When you purchase from Meowganics or create an account, we collect the necessary information to complete your orders:"),
        list(
          "Name, email address, phone number, shipping address, and billing address.",
          "Order details, such as selected litter scents, bag quantities, and subscription preferences.",
          "Basic device and browser information to ensure secure checkout and detect fraudulent transactions.",
        ),
      ),
      section(
        "how-we-use-your-information",
        "How We Use Your Information",
        p("We use your personal data to:"),
        list(
          "Process and fulfill orders, including shipping notifications and tracking updates.",
          "Handle customer support inquiries and process return or refund requests.",
          "Maintain subscription renewal cycles chosen by the customer.",
          "Communicate order status updates and occasional product announcements (opt-out anytime).",
        ),
      ),
      section(
        "third-party-service-providers",
        "Third-Party Service Providers",
        p("We do not sell your personal data. We share only necessary details with trusted partners:"),
        list(
          "**Payment Gateways:** Payment transactions are handled directly through encrypted payment providers. We do not store raw credit card numbers.",
          "**Shipping Couriers:** Delivery services receive only your address and contact details to deliver your order.",
        ),
      ),
      section(
        "data-security-retention",
        "Data Security & Retention",
        p("We employ standard encryption and security protocols to safeguard your information. We retain order records only as long as necessary for tax, accounting, and legal compliance."),
      ),
      section(
        "your-rights-contact",
        "Your Rights & Contact",
        p("You may request access to, correction of, or deletion of your personal data at any time. For questions regarding your privacy, contact us at:"),
        list(EMAIL_LINE, "Phone: [+91 98639 07908](tel:+919863907908)"),
      ),
    ],
  },
  termsPolicy: {
    title: "Terms & Conditions",
    updated: "Last updated: November 2026",
    metaTitle: "Terms & Conditions | Meowganics",
    metaDescription: "Terms and conditions governing orders and use of the Meowganics store.",
    intro: [
      "By visiting our site or purchasing products from Meowganics, you agree to the following terms and conditions.",
    ],
    sections: [
      section(
        "general-conditions",
        "General Conditions",
        p("We reserve the right to refuse service to anyone for any legitimate reason at any time. You agree not to reproduce, duplicate, copy, or exploit any portion of the service or product assets without written permission from Meowganics."),
      ),
      section(
        "products-and-pricing",
        "Products and Pricing",
        p("Prices for our products (including Clean Bean litter bags and accessories) are subject to change without notice. We reserve the right to modify or discontinue products at any time. We make every effort to display accurate descriptions, bag sizes, and scent details."),
      ),
      section(
        "billing-and-account-information",
        "Accuracy of Billing and Account Information",
        p("You agree to provide current, complete, and accurate purchase and shipping information for all orders placed through our store. If an order cannot be processed or if an address error occurs, we will attempt to reach you via email or phone."),
      ),
      section(
        "subscription-orders",
        "Subscription Orders",
        p("If you enroll in an automatic litter subscription, recurring charges will occur based on your selected delivery frequency. You can modify or cancel your subscription at any time before your scheduled renewal date by contacting us or managing your account."),
      ),
      section(
        "questions-contact",
        "Questions & Contact",
        p("For any questions regarding these Terms & Conditions, please reach out to us:"),
        list(EMAIL_LINE, "Phone: [+91 98639 07908](tel:+919863907908)"),
      ),
    ],
  },
  refundPolicy: {
    title: "Return & Refund Policy",
    updated: "Last updated: November 2026",
    metaTitle: "Return & Refund Policy | Meowganics",
    metaDescription: "30-Day Happiness Guarantee. Simple returns and refund details.",
    intro: [
      "We want you and your cat to have a great experience with Clean Bean. If you are not satisfied with your purchase, here is how our returns and refunds work.",
    ],
    sections: [
      section(
        "satisfaction-guarantee",
        "30-Day Satisfaction Guarantee",
        p("For first-time orders of Clean Bean Tofu Cat Litter:"),
        list(
          "If you or your cat are not satisfied with the litter within 30 days of delivery, contact us for a full product refund.",
          "You do not need to ship back opened or used bags of cat litter.",
        ),
      ),
      section(
        "unopened-bags-accessories",
        "Unopened Bags & Accessories",
        p("For unopened bags, multi-packs (12L, 18L), and accessories:"),
        list(
          "Items must be in original, unopened, and sealed condition.",
          "Return requests must be initiated within 30 days of delivery.",
          "Refunds are issued to your original payment method once the return is received.",
        ),
      ),
      section(
        "damaged-or-defective-items",
        "Damaged or Defective Items",
        p("If your package arrives damaged by shipping or has any manufacturing defect, please contact us with a photo of the package and your order number. We will send a free replacement immediately."),
      ),
      section(
        "how-to-request-a-refund",
        "How to Request a Refund",
        p("To request a return or refund, simply reach out to us:"),
        list(EMAIL_LINE, "Phone / WhatsApp: [+91 98639 07908](tel:+919863907908)"),
        p("Please include your order number and the item you would like to return."),
      ),
    ],
  },
}

/**
 * Converts a policy section's blocks to the plain-text format the dashboard
 * editor uses: paragraphs separated by blank lines, list items prefixed "- ".
 */
export function policyBlocksToText(blocks: PolicyBlock[]): string {
  return blocks
    .map((block) =>
      block.type === "paragraph" ? block.text : block.items.map((item) => `- ${item}`).join("\n"),
    )
    .join("\n\n")
}

export function policyTextToBlocks(text: string): PolicyBlock[] {
  const blocks: PolicyBlock[] = []
  const chunks = text.replace(/\r\n/g, "\n").split(/\n{2,}/)
  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((line) => line.trim()).filter(Boolean)
    if (!lines.length) continue
    let items: string[] = []
    let paragraph: string[] = []
    const flushItems = () => {
      if (items.length) blocks.push({ type: "list", items })
      items = []
    }
    const flushParagraph = () => {
      if (paragraph.length) blocks.push({ type: "paragraph", text: paragraph.join(" ") })
      paragraph = []
    }
    for (const line of lines) {
      if (/^[-*•]\s+/.test(line)) {
        flushParagraph()
        items.push(line.replace(/^[-*•]\s+/, ""))
      } else {
        flushItems()
        paragraph.push(line)
      }
    }
    flushItems()
    flushParagraph()
  }
  return blocks
}
