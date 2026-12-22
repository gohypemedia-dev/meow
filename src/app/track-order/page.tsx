import Image from "next/image"
import Link from "next/link"
import { Check, Package, Search, Truck, X } from "lucide-react"

import { trackOrderAction } from "@/app/actions/track-order"
import HeroScrollExperience from "@/components/HeroScrollExperience"
import { FitToScreen } from "@/components/account/ProfileDrawer"
import { resolvePage } from "@/lib/page-content"
import { getCurrentUser } from "@/lib/server/dal/auth"
import { findOrderForTracking, type TrackedOrder } from "@/lib/server/dal/order-tracking"
import { getSiteContent } from "@/lib/server/dal/site-content"
import { trackOrderLookupSchema } from "@/lib/validations/contact"

export const metadata = {
  title: "Track Your Order | Meowganics",
  description: "Check the status of your Meowganics order.",
}

export const dynamic = "force-dynamic"

type TrackOrderSearchParams = {
  order?: string
  email?: string
  postcode?: string
  status?: string
}

/* Look shared with the profile panel and checkout. */
const PAGE_BG = "bg-[radial-gradient(120%_80%_at_50%_0%,#FFFFFF_0%,#FEF8EA_55%,#CFE5F8_100%)]"
const LIGHT_CARD =
  "bg-[linear-gradient(150deg,#FFFFFF_0%,#FEF8EA_45%,#CFE5F8_100%)] border border-white/80 shadow-[inset_0_1px_0_#ffffff,0_12px_30px_rgba(17,17,17,0.10)]"
const DARK_CARD =
  "bg-[linear-gradient(160deg,#3a3a3a_0%,#111111_38%,#050505_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_rgba(17,17,17,0.35)]"
const FIELD =
  "h-12 w-full rounded-2xl border border-black/15 bg-white/85 px-4 text-[16px] sm:text-sm text-black outline-none transition placeholder:text-black/35 focus:border-black/60 focus:bg-white"
const PRIMARY =
  "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black font-heading text-sm font-semibold text-white shadow-[0_8px_20px_rgba(17,17,17,0.22)] transition hover:bg-black/85"

async function resolveLookup(
  params: TrackOrderSearchParams,
  user?: { id: string; email: string } | null,
) {
  if (params.status === "invalid") {
    return { message: "Enter your order number and the email used at checkout.", order: null }
  }
  if (!params.order || !params.email) {
    return { message: null, order: null }
  }
  const parsed = trackOrderLookupSchema.safeParse({
    order: params.order,
    email: params.email,
    postcode: params.postcode || undefined,
  })
  if (!parsed.success) {
    return { message: "Enter your order number and the email used at checkout.", order: null }
  }
  try {
    const order = await findOrderForTracking(parsed.data, user)
    return order
      ? { message: null, order }
      : {
          message: "We couldn't find an order with those details. Check the order number (e.g. MG-00012) and the email you used at checkout.",
          order: null,
        }
  } catch {
    return { message: "Order tracking is temporarily unavailable. Please try again shortly.", order: null }
  }
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
const formatMoney = (amount: number) => `₹${amount.toLocaleString("en-IN")}`

const STEPS = [
  { key: "PENDING", label: "Received", icon: Check },
  { key: "CONFIRMED", label: "Packed", icon: Package },
  { key: "FULFILLED", label: "Shipped", icon: Truck },
] as const

function Progress({ status }: { status: TrackedOrder["status"] }) {
  if (status === "CANCELLED") {
    return (
      <div className="mt-5 flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-200 ring-1 ring-rose-400/30">
        <X className="size-4" /> Cancelled
      </div>
    )
  }
  const reached = STEPS.findIndex((step) => step.key === status)
  return (
    <ol className="mt-6 grid grid-cols-3">
      {STEPS.map((step, index) => {
        const done = index <= reached
        const Icon = step.icon
        return (
          <li key={step.key} className="relative flex flex-col items-center gap-2 text-center">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={`absolute right-1/2 top-[18px] h-0.5 w-full -translate-y-1/2 ${index <= reached ? "bg-[#A9D3F4]" : "bg-white/15"}`}
              />
            )}
            <span
              className={`relative flex size-9 items-center justify-center rounded-full ${
                done ? "bg-[#A9D3F4] text-black" : "bg-white/10 text-white/40 ring-1 ring-white/15"
              }`}
            >
              <Icon className="size-4" strokeWidth={2.4} />
            </span>
            <span className={`text-xs font-semibold ${done ? "text-white" : "text-white/40"}`}>{step.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default async function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<TrackOrderSearchParams>
}) {
  const params = await searchParams
  const user = await getCurrentUser().catch(() => null)
  const [lookup, siteContent] = await Promise.all([
    resolveLookup(params, user),
    getSiteContent(),
  ])
  const page = resolvePage("trackOrderPage", siteContent.trackOrderPage)
  const order = lookup.order

  return (
    <main className={`relative min-h-svh ${PAGE_BG} text-black`}>
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
        <HeroScrollExperience />
      </div>
      <div className="fixed inset-0 bg-white/45 backdrop-blur-xl" aria-hidden="true" />

      <div className="relative flex min-h-svh items-center justify-center min-[480px]:justify-end p-3 lg:p-6">
        <aside
          aria-label="Track your order"
          className="relative flex max-h-[calc(100svh-1.5rem)] w-full max-w-[440px] flex-col overflow-hidden rounded-[36px] lg:max-h-[calc(100svh-3rem)] lg:rounded-[38px] bg-[radial-gradient(120%_80%_at_50%_0%,#FFFFFF_0%,#FEF8EA_55%,#CFE5F8_100%)] text-black shadow-[0_25px_70px_rgba(0,0,0,0.3)] ring-1 ring-black/5"
        >
          <FitToScreen>
            {/* Result */}
            {order && (
              <section aria-live="polite" className={`rounded-[30px] p-5 text-white ${DARK_CARD}`}>
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href="/"
                    aria-label="Back to shop"
                    className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white transition hover:bg-white/15"
                  >
                    <X className="size-5" />
                  </Link>
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/15">
                    {order.statusLabel}
                  </span>
                </div>
                <div className="mt-3">
                  <p className="text-xs uppercase tracking-wider text-white/50">Order</p>
                  <p className="font-heading text-2xl font-semibold">{order.reference}</p>
                </div>
                <p className="mt-2 text-sm text-white/65">{order.statusDetail}</p>

                <Progress status={order.status} />

                <dl className="mt-5 grid grid-cols-2 gap-2.5 text-sm">
                  <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
                    <dt className="text-[11px] uppercase tracking-wider text-white/45">Placed</dt>
                    <dd className="mt-0.5 font-semibold">{formatDate(order.placedAt)}</dd>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
                    <dt className="text-[11px] uppercase tracking-wider text-white/45">Total</dt>
                    <dd className="mt-0.5 font-semibold">{formatMoney(order.total)}</dd>
                  </div>
                  {order.city && (
                    <div className="col-span-2 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
                      <dt className="text-[11px] uppercase tracking-wider text-white/45">Delivering to</dt>
                      <dd className="mt-0.5 truncate font-semibold">{order.city}</dd>
                    </div>
                  )}
                </dl>

                <ul className="mt-4 space-y-2.5 border-t border-white/10 pt-4 text-sm text-white/75">
                  {order.items.map((item, index) => (
                    <li key={`${item.title}-${index}`} className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/15">
                          {item.image ? (
                            <Image src={item.image} alt={item.title} fill sizes="40px" className="object-cover" />
                          ) : (
                            <Package className="size-4 text-white/50" />
                          )}
                        </div>
                        <span className="truncate">{item.title}</span>
                      </div>
                      <span className="shrink-0 text-white/55">× {item.quantity}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Details when order is found, otherwise lookup form */}
            {order ? (
              <section className={`rounded-[30px] p-5 ${LIGHT_CARD}`}>
                <h2 className="flex items-center gap-2.5 font-heading text-lg font-semibold">
                  <span className="flex size-8 items-center justify-center rounded-full bg-black text-white">
                    <Package className="size-4" />
                  </span>
                  Order details
                </h2>

                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-black/65">
                    <dt>Subtotal</dt>
                    <dd className="font-medium text-black">{formatMoney(order.subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-black/65">
                    <dt>Shipping{order.shippingMethod ? ` (${order.shippingMethod})` : ""}</dt>
                    <dd className="font-medium text-black">
                      {order.shipping === 0 ? "Free" : formatMoney(order.shipping)}
                    </dd>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Discount</dt>
                      <dd className="font-medium">−{formatMoney(order.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-black/10 pt-2 font-heading text-base font-semibold text-black">
                    <dt>Total</dt>
                    <dd>{formatMoney(order.total)}</dd>
                  </div>
                </dl>

                {(order.shippingAddress || order.paymentMethod) && (
                  <div className="mt-4 grid gap-3 border-t border-black/10 pt-4 text-xs text-black/65">
                    {order.shippingAddress && (
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-black/45">Delivery address</p>
                        <p className="mt-1 text-sm text-black/80">
                          {[
                            order.shippingAddress.name,
                            order.shippingAddress.line1,
                            [order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.postalCode]
                              .filter(Boolean)
                              .join(" "),
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>
                    )}
                    {order.paymentMethod && (
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-black/45">Payment</p>
                        <p className="mt-0.5 text-sm text-black/80">{order.paymentMethod}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4 text-xs">
                  <Link href="/track-order" className="font-semibold text-black underline underline-offset-2 hover:text-black/70">
                    Track another order
                  </Link>
                  <Link href="/contact-us" className="text-black/55 underline underline-offset-2 hover:text-black">
                    Need help?
                  </Link>
                </div>
              </section>
            ) : (
              <section className={`rounded-[30px] p-5 ${LIGHT_CARD}`}>
                <div className="flex items-center justify-between gap-2.5">
                  <h2 className="flex items-center gap-2.5 font-heading text-lg font-semibold">
                    <span className="flex size-8 items-center justify-center rounded-full bg-black text-white">
                      <Search className="size-4" />
                    </span>
                    Find your order
                  </h2>
                  <Link
                    href="/"
                    aria-label="Back to shop"
                    className="flex size-9 items-center justify-center rounded-full border border-black/15 bg-white/70 text-black/70 transition hover:bg-white hover:text-black"
                  >
                    <X className="size-4" />
                  </Link>
                </div>

                {lookup.message && (
                  <p role="status" className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    {lookup.message}
                  </p>
                )}

                <form action={trackOrderAction} className="mt-4 grid gap-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-black/60">Order number</span>
                    <input
                      name="order-number"
                      type="text"
                      required
                      autoComplete="off"
                      defaultValue={params.order ?? ""}
                      placeholder="e.g. MG-00012"
                      className={FIELD}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-black/60">Email used at checkout</span>
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      defaultValue={params.email ?? user?.email ?? ""}
                      placeholder="you@example.com"
                      className={FIELD}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-black/60">
                      Delivery PIN code <span className="font-normal text-black/40">(optional)</span>
                    </span>
                    <input
                      name="postcode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      autoComplete="postal-code"
                      defaultValue={params.postcode ?? ""}
                      placeholder="110001"
                      className={FIELD}
                    />
                  </label>
                  <button type="submit" className={`${PRIMARY} mt-2`}>
                    {page.text("intro", "button")}
                  </button>
                </form>
                <p className="mt-3 text-center text-xs text-black/45">
                  Your order number is in your confirmation email. Need help?{" "}
                  <Link href="/contact-us" className="underline underline-offset-2 hover:text-black">
                    Contact us
                  </Link>
                  {" · "}
                  <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-black">
                    Privacy Policy
                  </Link>
                </p>
              </section>
            )}
          </FitToScreen>
        </aside>
      </div>
    </main>
  )
}
