import { config } from "dotenv"
config({ path: [".env.local", ".env"], quiet: true })

import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "../src/generated/prisma/client"

/**
 * Creates the Clean Bean product (and the GETOFF40ON499 cart coupon) that the
 * storefront showed before it was connected to the database, so there is
 * something to edit in Dashboard → Products and Discounts.
 *
 *   npm run db:seed-storefront
 *
 * Safe to run again: anything that already exists is left untouched.
 */
const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error("DATABASE_URL is not set (see .env.local).")
  process.exit(1)
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 10_000, max: 1 }),
})

const PRODUCT_SLUG = "clean-bean"

async function main() {
  try {
    const existing = await prisma.product.findUnique({ where: { slug: PRODUCT_SLUG }, select: { id: true } })
    if (existing) {
      console.log("Clean Bean product already exists, left unchanged.")
    } else {
      const product = await prisma.product.create({
        data: {
          title: "Clean Bean Tofu Litter",
          slug: PRODUCT_SLUG,
          description:
            "Made with natural tofu-based ingredients, CleanBean creates a cleaner, more comfortable litter experience for your cat and a fresher home for you.",
          status: "ACTIVE",
          tags: ["Strong Clumping", "Low Dust", "Odour Control", "Plant-Based", "Flushable", "Light Weight", "Easy Scoop"],
          details: [{ name: "Net weight", value: "2.75 kg" }],
          variants: {
            create: {
              title: "Original Unscented (6+1)L",
              sku: "CLEANBEAN-ORIGINAL-7L",
              price: 860,
              compareAtPrice: null,
              inventoryQuantity: 100,
            },
          },
          images: {
            create: [
              { objectKey: "/showcase/meow/IMG_7598.PNG", altText: "Clean Bean tofu cat litter", position: 0 },
            ],
          },
        },
        select: { id: true },
      })
      console.log(`Created Clean Bean product (${product.id}).`)
    }

    const coupon = await prisma.discount.findUnique({ where: { code: "GETOFF40ON499" }, select: { id: true } })
    if (coupon) {
      console.log("GETOFF40ON499 coupon already exists, left unchanged.")
    } else {
      await prisma.discount.create({
        data: {
          title: "₹40 off orders of ₹499+",
          code: "GETOFF40ON499",
          type: "ORDER",
          method: "CODE",
          status: "ACTIVE",
          valueType: "FIXED",
          value: 40,
          appliesTo: "ALL",
          minimumType: "AMOUNT",
          minimumAmount: 499,
        },
      })
      console.log("Created GETOFF40ON499 coupon.")
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
