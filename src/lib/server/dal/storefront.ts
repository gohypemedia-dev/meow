import "server-only"

import { unstable_cache } from "next/cache"
import { cache } from "react"

import type { AvailableCoupon } from "@/lib/coupons"
import { getPrisma } from "@/lib/server/db"
import { STOREFRONT_CACHE_SECONDS, STOREFRONT_CACHE_TAG } from "@/lib/server/storefront-cache"
import { CLEAN_BEAN, type CleanBeanData } from "@/lib/storefront"
import { preferOptimizedImage } from "@/lib/optimized-images"

/** The storefront sells one product: this slug, else the newest active product. */
export const STOREFRONT_PRODUCT_SLUG = "clean-bean"

function imageUrl(objectKey: string) {
  if (objectKey.startsWith("/")) return preferOptimizedImage(objectKey)
  if (objectKey.startsWith("uploads/")) return `/${objectKey}`
  const baseUrl = process.env.R2_PUBLIC_URL?.replace(/\/$/, "")
  return baseUrl ? `${baseUrl}/${objectKey}` : null
}

function detailValue(details: unknown, names: string[]): string {
  if (!Array.isArray(details)) return ""
  const wanted = names.map((name) => name.toLowerCase())
  for (const detail of details) {
    if (!detail || typeof detail !== "object") continue
    const { name, value } = detail as { name?: unknown; value?: unknown }
    if (typeof name === "string" && typeof value === "string" && wanted.includes(name.trim().toLowerCase())) {
      return value.trim()
    }
  }
  return ""
}

const PRODUCT_SELECT = {
  id: true,
  slug: true,
  title: true,
  description: true,
  tags: true,
  details: true,
  variants: {
    orderBy: { createdAt: "asc" as const },
    select: { id: true, price: true, compareAtPrice: true, inventoryQuantity: true },
  },
  images: {
    orderBy: { position: "asc" as const },
    take: 12,
    select: { objectKey: true },
  },
}

/**
 * The product the storefront sells, from Dashboard → Products, or the
 * built-in Clean Bean data when there's no active product.
 */
async function loadStorefrontProduct(): Promise<CleanBeanData> {
  const prisma = getPrisma()
  const product =
    (await prisma.product.findFirst({
      where: { slug: STOREFRONT_PRODUCT_SLUG, status: "ACTIVE" },
      select: PRODUCT_SELECT,
    })) ??
    (await prisma.product.findFirst({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: PRODUCT_SELECT,
    }))

  if (!product) return CLEAN_BEAN

  const variant = product.variants[0]
  const images = product.images
    .map((image) => imageUrl(image.objectKey))
    .filter((url): url is string => Boolean(url))
  const price = variant ? Number(variant.price) : CLEAN_BEAN.price
  const compareAt = variant?.compareAtPrice ? Number(variant.compareAtPrice) : undefined

  return {
    productId: product.id,
    variantId: variant?.id ?? null,
    slug: product.slug,
    name: product.title,
    description: product.description?.trim() || CLEAN_BEAN.description,
    price,
    compareAtPrice: compareAt && compareAt > 0 ? compareAt : undefined,
    subscribePrice: Number(detailValue(product.details, ["Subscription price", "Subscribe price"])) || CLEAN_BEAN.subscribePrice,
    image: images[0] ?? CLEAN_BEAN.image,
    images: images.length > 0 ? images : CLEAN_BEAN.images,
    currencyCode: "INR",
    available: product.variants.some((v) => v.inventoryQuantity > 0),
    tags: product.tags,
    netWeight: detailValue(product.details, ["Net weight", "Net wt", "Weight"]),
  }
}

function rupees(value: number) {
  return `₹${Math.round(value).toLocaleString("en-IN")}`
}

/**
 * Discount codes the cart can offer: active, inside their dates, under their
 * usage limit, taking money off the order (or off the storefront product).
 */
async function loadCartCoupons(productIdPromise: Promise<string | null>): Promise<AvailableCoupon[]> {
  const now = new Date()
  const discounts = await getPrisma().discount.findMany({
    where: {
      method: "CODE",
      status: "ACTIVE",
      code: { not: null },
      type: { in: ["ORDER", "PRODUCT"] },
      valueType: { in: ["FIXED", "PERCENTAGE"] },
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      code: true,
      title: true,
      type: true,
      valueType: true,
      value: true,
      appliesTo: true,
      productIds: true,
      minimumType: true,
      minimumAmount: true,
      usageLimit: true,
      usageCount: true,
    },
  })
  // Query first, then wait for the product: both round trips run in parallel.
  const productId = await productIdPromise

  return discounts
    .filter(
      (discount) =>
        discount.code &&
        discount.value &&
        Number(discount.value) > 0 &&
        (discount.usageLimit === null || discount.usageCount < discount.usageLimit) &&
        (discount.appliesTo === "ALL" ||
          (discount.appliesTo === "PRODUCTS" && productId !== null && discount.productIds.includes(productId))),
    )
    .map((discount) => {
      const code = (discount.code as string).toUpperCase()
      const value = Number(discount.value)
      const isPercent = discount.valueType === "PERCENTAGE"
      const minOrder =
        discount.minimumType === "AMOUNT" && discount.minimumAmount ? Number(discount.minimumAmount) : undefined
      const off = isPercent ? `${value}%` : rupees(value)
      return {
        code,
        title: `Save ${off} with '${code}'`,
        description: minOrder
          ? `Get ${off} off on orders of ${rupees(minOrder)} and above`
          : discount.title || `Use '${code}' at checkout`,
        ...(isPercent ? { discountPercent: Math.min(value, 100) } : { discountAmount: value }),
        ...(minOrder ? { minOrder } : {}),
      }
    })
}

export type StorefrontData = { product: CleanBeanData; coupons: AvailableCoupon[] }

/**
 * Product + cart coupons, cached across requests (tag: storefront) so page
 * renders don't wait on the database. Dashboard saves expire it right away.
 */
const loadStorefrontData = unstable_cache(
  async (): Promise<StorefrontData> => {
    const productPromise = loadStorefrontProduct()
    const [product, coupons] = await Promise.all([
      productPromise,
      loadCartCoupons(productPromise.then((p) => p.productId)),
    ])
    return { product, coupons }
  },
  ["storefront-data-v2"],
  { tags: [STOREFRONT_CACHE_TAG], revalidate: STOREFRONT_CACHE_SECONDS },
)

/**
 * Falls back to the built-in Clean Bean data (and no coupons) when the
 * database is unreachable, so the storefront never breaks because of the
 * backend. Failures aren't cached: the next request tries the database again.
 */
export const getStorefrontData = cache(async (): Promise<StorefrontData> => {
  try {
    return await loadStorefrontData()
  } catch (error) {
    console.error("[storefront] product/coupons fell back to built-in data", error)
    return { product: CLEAN_BEAN, coupons: [] }
  }
})

/** The product the storefront sells (cached; see getStorefrontData). */
export const getStorefrontProduct = cache(async (): Promise<CleanBeanData> => (await getStorefrontData()).product)

/** Cart coupons for the storefront product (cached; see getStorefrontData). */
export const listCartCoupons = cache(async (): Promise<AvailableCoupon[]> => (await getStorefrontData()).coupons)
