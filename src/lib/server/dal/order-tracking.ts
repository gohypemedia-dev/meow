import "server-only"

import { getPrisma } from "@/lib/server/db"
import type { TrackOrderLookup } from "@/lib/validations/contact"

export type TrackedOrder = {
  reference: string
  status: "PENDING" | "CONFIRMED" | "FULFILLED" | "CANCELLED"
  statusLabel: string
  statusDetail: string
  placedAt: string
  total: number
  subtotal: number
  discount: number
  shipping: number
  currency: string
  itemCount: number
  items: Array<{ title: string; quantity: number; unitPrice: number; total: number; image: string | null }>
  paymentMethod: string | null
  shippingMethod: string | null
  city: string | null
  shippingAddress: {
    name?: string
    line1?: string
    city?: string
    state?: string
    postalCode?: string
  } | null
}

const STATUS_COPY: Record<TrackedOrder["status"], { label: string; detail: string }> = {
  PENDING: {
    label: "Order received",
    detail: "We have your order and will confirm it shortly.",
  },
  CONFIRMED: {
    label: "Being prepared",
    detail: "Confirmed! Your Clean Bean is being packed and will ship soon.",
  },
  FULFILLED: {
    label: "Shipped",
    detail: "Your order is on its way. Delivery usually takes 2 to 5 business days.",
  },
  CANCELLED: {
    label: "Cancelled",
    detail: "This order was cancelled. Any online payment will be refunded to the original method.",
  },
}

/**
 * Public, unauthenticated lookup. The email (and optional PIN code) act as
 * the shared secret, so nothing is returned unless both match.
 */
export async function findOrderForTracking(
  lookup: TrackOrderLookup,
  user?: { id: string; email: string } | null,
): Promise<TrackedOrder | null> {
  const number = Number.parseInt(lookup.order, 10)
  if (!Number.isFinite(number) || number <= 0) return null

  const normalizedEmail = lookup.email.trim()
  const isSignedInAccountEmail = user && user.email.toLowerCase() === normalizedEmail.toLowerCase()

  const order = await getPrisma().order.findFirst({
    // Email typed with different capitals or spaces should still match.
    // If signed in with their account email, also match orders linked to their userId.
    where: isSignedInAccountEmail
      ? { number, OR: [{ email: { equals: normalizedEmail, mode: "insensitive" } }, { userId: user.id }] }
      : { number, email: { equals: normalizedEmail, mode: "insensitive" } },
    select: {
      number: true,
      status: true,
      subtotal: true,
      discount: true,
      shipping: true,
      total: true,
      currency: true,
      createdAt: true,
      paymentMethod: true,
      shippingMethod: true,
      shippingAddress: true,
      items: {
        select: {
          title: true,
          quantity: true,
          unitPrice: true,
          total: true,
          variant: {
            select: {
              product: {
                select: {
                  images: { take: 1, orderBy: { position: "asc" }, select: { objectKey: true } },
                },
              },
            },
          },
        },
      },
    },
  })

  if (!order) return null

  const address =
    order.shippingAddress && typeof order.shippingAddress === "object" && !Array.isArray(order.shippingAddress)
      ? (order.shippingAddress as Record<string, unknown>)
      : null
  const postalCode = typeof address?.postalCode === "string" ? address.postalCode : null

  if (lookup.postcode && postalCode && lookup.postcode.replace(/\s/g, "") !== postalCode.replace(/\s/g, "")) {
    return null
  }

  const copy = STATUS_COPY[order.status]

  return {
    reference: `MG-${String(order.number).padStart(5, "0")}`,
    status: order.status,
    statusLabel: copy.label,
    statusDetail: copy.detail,
    placedAt: order.createdAt.toISOString(),
    total: Number(order.total),
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    shipping: Number(order.shipping),
    currency: order.currency,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items: order.items.map((item) => {
      const key = item.variant?.product.images[0]?.objectKey ?? null
      const image = key && (key.startsWith("http://") || key.startsWith("https://") || key.startsWith("/")) ? key : null
      return {
        title: item.title,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        total: Number(item.total),
        image,
      }
    }),
    paymentMethod: order.paymentMethod,
    shippingMethod: order.shippingMethod,
    city: typeof address?.city === "string" ? address.city : null,
    shippingAddress: address
      ? {
          name: typeof address.name === "string" ? address.name : undefined,
          line1: typeof address.line1 === "string" ? address.line1 : undefined,
          city: typeof address.city === "string" ? address.city : undefined,
          state: typeof address.state === "string" ? address.state : undefined,
          postalCode: typeof address.postalCode === "string" ? address.postalCode : undefined,
        }
      : null,
  }
}

export type RecentOrder = {
  reference: string
  number: number
  /** Email the order was placed with (can differ from the signed-in account's). */
  email: string
  status: TrackedOrder["status"]
  statusLabel: string
  placedAt: string
  total: number
  itemCount: number
}

/** A signed-in customer's latest orders (placed signed in, or as a guest with the same email). */
export async function listRecentOrders(user: { id: string; email: string }, take = 5): Promise<RecentOrder[]> {
  const orders = await getPrisma().order.findMany({
    where: { OR: [{ userId: user.id }, { email: { equals: user.email, mode: "insensitive" } }] },
    orderBy: { createdAt: "desc" },
    take,
    select: { number: true, email: true, status: true, total: true, createdAt: true, items: { select: { quantity: true } } },
  })
  return orders.map((order) => ({
    reference: `MG-${String(order.number).padStart(5, "0")}`,
    number: order.number,
    email: order.email,
    status: order.status,
    statusLabel: STATUS_COPY[order.status].label,
    placedAt: order.createdAt.toISOString(),
    total: Number(order.total),
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
  }))
}
