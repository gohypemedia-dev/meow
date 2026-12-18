"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Banknote,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  Minus,
  PawPrint,
  Plus,
  QrCode,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from "lucide-react";

import {
  confirmRazorpayOrderAction,
  createRazorpayOrderAction,
  placeOrderAction,
  validatePromoCodeAction,
} from "@/app/actions/checkout";
import { useCart } from "@/context/CartContext";
import { authClient } from "@/lib/auth-client";
import { automaticDiscountFor, AUTOMATIC_DISCOUNT } from "@/lib/checkout-rules";
import { loadRazorpayCheckoutScript } from "@/lib/razorpay-client";
import { PRODUCT_DETAILS_HREF } from "@/lib/show-product";
import { formatPrice, useCleanBean } from "@/lib/useCleanBean";

/* ───────────────────────── Look (shared with the profile panel) ───────────────────────── */

const PAGE_BG = "bg-[radial-gradient(120%_80%_at_50%_0%,#FFFFFF_0%,#FEF8EA_55%,#CFE5F8_100%)]";
const LIGHT_CARD =
  "bg-[linear-gradient(150deg,#FFFFFF_0%,#FEF8EA_45%,#CFE5F8_100%)] border border-white/80 shadow-[inset_0_1px_0_#ffffff,0_12px_30px_rgba(17,17,17,0.10)]";
const DARK_CARD =
  "bg-[linear-gradient(160deg,#3a3a3a_0%,#111111_38%,#050505_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_rgba(17,17,17,0.35)]";
const CHROME =
  "bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#CFE5F8_28%,#8FBEE5_68%,#3E6F99_100%)] shadow-[0_10px_24px_rgba(17,17,17,0.25),inset_0_-4px_10px_rgba(17,17,17,0.2)]";
const FIELD =
  "h-12 w-full rounded-2xl border border-black/15 bg-white/85 px-4 text-[16px] sm:text-sm text-black outline-none transition placeholder:text-black/35 focus:border-black/60 focus:bg-white";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman & Nicobar Islands",
  "Chandigarh", "Dadra & Nagar Haveli and Daman & Diu", "Jammu & Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const SAVED_DETAILS_KEY = "meowganics_checkout_details";

type Details = {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  postalCode: string;
};

const EMPTY_DETAILS: Details = {
  email: "",
  phone: "",
  firstName: "",
  lastName: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  postalCode: "",
};

type Promo = { code: string; amount: number; title: string };
type Placed = { reference: string; total: number; paymentMethod: "cod" | "online" | "free"; email: string };

/* ───────────────────────── Small pieces ───────────────────────── */

function Field({
  label,
  optional,
  className = "",
  children,
}: {
  label: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-xs font-semibold text-black/60">
        {label}
        {optional && <span className="font-normal text-black/40"> (optional)</span>}
      </span>
      {children}
    </label>
  );
}

function Section({
  step,
  title,
  children,
  aside,
}: {
  step: number;
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className={`rounded-[30px] p-5 sm:p-6 ${LIGHT_CARD}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-heading text-lg font-semibold">
          <span className="flex size-7 items-center justify-center rounded-full bg-black text-xs font-bold text-white">
            {step}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/* ───────────────────────── Page ───────────────────────── */

export default function StorefrontCheckout({ onlinePaymentEnabled }: { onlinePaymentEnabled: boolean }) {
  const product = useCleanBean();
  const { cart, addToCart, clearCart } = useCart();
  const { data: session } = authClient.useSession();
  const fmt = (n: number) => formatPrice(n, product.currencyCode);

  // The store sells one product: the bag's total quantity is what's ordered.
  const quantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  const [cartReady, setCartReady] = useState(false);

  const [details, setDetails] = useState<Details>(EMPTY_DETAILS);
  const [payment, setPayment] = useState<"cod" | "online">(onlinePaymentEnabled ? "online" : "cod");
  const [promo, setPromo] = useState<Promo | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [step, setStep] = useState<"details" | "payment">("details");
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState({ name: "", address1: "", address2: "", city: "", state: "", postalCode: "" });
  const setBill = (key: keyof typeof billing) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setBilling((current) => ({ ...current, [key]: event.target.value }));

  const set = (key: keyof Details) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDetails((current) => ({ ...current, [key]: event.target.value }));

  // Cart comes from localStorage after mount; wait a tick before showing "empty".
  useEffect(() => {
    const timer = setTimeout(() => setCartReady(true), 150);
    return () => clearTimeout(timer);
  }, []);

  // Returning customers: fill in the details used last time.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_DETAILS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Details>;
        const frame = requestAnimationFrame(() => setDetails((current) => ({ ...current, ...parsed })));
        return () => cancelAnimationFrame(frame);
      }
    } catch {
      /* ignore bad saved data */
    }
  }, []);

  // Signed in: use the account's email and name where nothing is filled in yet.
  const sessionEmail = session?.user.email;
  const sessionName = session?.user.name;
  useEffect(() => {
    if (!sessionEmail) return;
    const [first = "", ...rest] = (sessionName ?? "").trim().split(/\s+/);
    const frame = requestAnimationFrame(() =>
      setDetails((current) => ({
        ...current,
        email: current.email || sessionEmail,
        firstName: current.firstName || first,
        lastName: current.lastName || rest.join(" "),
      }))
    );
    return () => cancelAnimationFrame(frame);
  }, [sessionEmail, sessionName]);

  const subtotal = product.price * quantity;
  const automatic = promo ? 0 : automaticDiscountFor(subtotal);
  const discount = promo ? Math.min(promo.amount, subtotal) : automatic;
  const total = Math.max(0, subtotal - discount);
  const savings = (product.compareAtPrice ?? 0) > product.price ? ((product.compareAtPrice ?? 0) - product.price) * quantity : 0;

  // A coupon applied in the cart arrives as ?code=…
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code")?.trim().toUpperCase();
    if (code) {
      const frame = requestAnimationFrame(() => {
        setPromoInput(code);
        setPromoOpen(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  const applyPromo = async (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (!code || quantity === 0) return;
    setCheckingPromo(true);
    setPromoMessage(null);
    try {
      const result = await validatePromoCodeAction(code, subtotal, quantity);
      if (!result.success) {
        setPromo(null);
        setPromoMessage(result.message);
        return;
      }
      setPromo({ code: result.code, amount: result.amount, title: result.title });
      setPromoInput("");
      setPromoOpen(false);
    } catch {
      setPromoMessage("That code couldn't be checked. Try again.");
    } finally {
      setCheckingPromo(false);
    }
  };

  // Apply a code from the cart once the bag has loaded; re-check if the quantity changes.
  const promoCode = promo?.code;
  const urlCode = promoOpen && !promo ? promoInput : "";
  const promoKey = useMemo(() => `${promoCode ?? urlCode}|${quantity}`, [promoCode, urlCode, quantity]);
  useEffect(() => {
    const code = promoCode ?? urlCode;
    if (!code || quantity === 0) return;
    const timer = setTimeout(() => void applyPromo(code), 0);
    return () => clearTimeout(timer);
    // applyPromo reads the latest subtotal; promoKey captures what should trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promoKey]);

  const changeQuantity = (delta: number) => {
    const next = Math.min(20, Math.max(1, quantity + delta));
    if (next === quantity) return;
    const template = cart[0];
    clearCart();
    addToCart(
      {
        productId: template?.productId ?? "clean-bean-original",
        name: product.name,
        size: template?.size ?? { id: "standard", name: "Standard Pack", volume: "" },
        price: product.price,
        image: product.image,
        quantity: next,
      },
      false
    );
  };

  const orderPayload = (paymentMethod: string) => ({
    ...details,
    country: "India",
    shippingMethod: "standard" as const,
    paymentMethod,
    promoCode: promo?.code,
    billingAddress: billingSame ? undefined : billing,
    newsletter: false,
    items: [{ productId: product.productId ?? "", size: "", quantity }],
  });

  const finish = (reference: string, paidTotal: number, method: Placed["paymentMethod"]) => {
    try {
      const { email: _email, ...address } = details;
      void _email;
      localStorage.setItem(SAVED_DETAILS_KEY, JSON.stringify({ ...address, email: details.email }));
    } catch {
      /* storage full or blocked: nothing to do */
    }
    clearCart();
    setPlaced({ reference, total: paidTotal, paymentMethod: method, email: details.email });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goTo = (next: "details" | "payment") => {
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    // Step 1: the browser has checked the fields; move on to payment.
    if (step === "details") {
      goTo("payment");
      return;
    }
    if (!product.productId) {
      setError("This product can't be ordered right now. Please try again shortly.");
      return;
    }
    if (!product.available) {
      setError(`${product.name} is out of stock right now.`);
      return;
    }
    setSubmitting(true);

    try {
      // Fully covered by a coupon, or cash on delivery: place the order directly.
      if (total === 0 || payment === "cod") {
        const method = total === 0 ? "FREE_PROMO" : "cod";
        const result = await placeOrderAction(orderPayload(method));
        if (!result.success) {
          setError(result.message);
          return;
        }
        finish(result.reference, result.total, total === 0 ? "free" : "cod");
        return;
      }

      // Online payment via Razorpay.
      const ready = await loadRazorpayCheckoutScript();
      if (!ready || !window.Razorpay) {
        setError("The payment window couldn't load. Check your connection, or choose cash on delivery.");
        return;
      }
      const created = await createRazorpayOrderAction(orderPayload("razorpay"));
      if (!created.success) {
        setError(created.message);
        return;
      }

      await new Promise<void>((resolve) => {
        const razorpay = new window.Razorpay!({
          key: created.keyId,
          amount: created.amount,
          currency: created.currency,
          name: "Meowganics",
          description: `${product.name} × ${quantity}`,
          order_id: created.razorpayOrderId,
          prefill: {
            name: `${details.firstName} ${details.lastName}`.trim(),
            email: details.email,
            contact: details.phone,
          },
          theme: { color: "#111111" },
          modal: {
            confirm_close: true,
            ondismiss: () => {
              setError("Payment was cancelled. Your bag is saved, so you can try again anytime.");
              resolve();
            },
          },
          handler: async (response) => {
            const confirmed = await confirmRazorpayOrderAction({
              ...orderPayload("razorpay"),
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }).catch(() => null);
            if (confirmed?.success) {
              finish(confirmed.reference, confirmed.total, "online");
            } else {
              setError(
                `Your payment went through (ref ${response.razorpay_payment_id}) but we couldn't confirm the order automatically. We'll sort it out; please contact us with this reference.`
              );
            }
            resolve();
          },
        });
        razorpay.on("payment.failed", (failure) => {
          setError((failure as { error?: { description?: string } })?.error?.description || "The payment was declined. Try another method.");
        });
        razorpay.open();
      });
    } catch {
      setError("We couldn't place your order right now. Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  };

  /* ───────── Header (shared by every state) ───────── */
  const header = (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
      <Link href="/" aria-label="Meowganics home" className="transition-opacity hover:opacity-80">
        <Image
          src="/meowganics_logo_transparent.png"
          alt="Meowganics"
          width={1776}
          height={725}
          priority
          className="h-auto w-[150px] sm:w-[190px]"
        />
      </Link>
      <span className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-xs font-semibold text-black/70 ring-1 ring-black/5">
        <Lock className="size-3.5" />
        Secure checkout
      </span>
    </header>
  );

  /* ───────── Order placed ───────── */
  if (placed) {
    return (
      <main className={`min-h-svh ${PAGE_BG} pb-12 text-black`}>
        {header}
        <div className="mx-auto mt-8 w-full max-w-lg px-4 sm:mt-14">
          <section className={`relative overflow-hidden rounded-[36px] px-6 pb-8 pt-10 text-center text-white ${DARK_CARD}`}>
            <div className={`mx-auto flex size-20 items-center justify-center rounded-full ${CHROME}`}>
              <PawPrint className="size-9 fill-black/85 text-black/85" />
            </div>
            <h1 className="mt-5 font-heading text-2xl font-semibold sm:text-3xl">Thank you! Order placed</h1>
            <p className="mt-2 text-sm text-white/65">
              Your order <span className="font-semibold text-white">{placed.reference}</span> is confirmed.
              {placed.email && <> A confirmation is on its way to {placed.email}.</>}
            </p>
            <div className="mx-auto mt-6 grid max-w-xs grid-cols-2 gap-3 text-left">
              <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                <p className="text-[11px] uppercase tracking-wider text-white/50">Total</p>
                <p className="font-heading text-lg font-semibold">{fmt(placed.total)}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/15">
                <p className="text-[11px] uppercase tracking-wider text-white/50">Payment</p>
                <p className="font-heading text-sm font-semibold leading-6">
                  {placed.paymentMethod === "cod" ? "Cash on delivery" : placed.paymentMethod === "free" ? "Covered by coupon" : "Paid online"}
                </p>
              </div>
            </div>
            <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
              <Link
                href={`/track-order?order=${encodeURIComponent(placed.reference)}&email=${encodeURIComponent(placed.email)}`}
                className="flex h-12 items-center justify-center rounded-full bg-white font-heading text-sm font-semibold text-black transition hover:bg-white/90"
              >
                Track order
              </Link>
              <Link
                href={PRODUCT_DETAILS_HREF}
                className="flex h-12 items-center justify-center rounded-full border border-white/60 font-heading text-sm font-semibold transition hover:bg-white hover:text-black"
              >
                Continue shopping
              </Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  /* ───────── Empty bag ───────── */
  if (cartReady && quantity === 0) {
    return (
      <main className={`min-h-svh ${PAGE_BG} pb-12 text-black`}>
        {header}
        <div className="mx-auto mt-10 w-full max-w-md px-4 sm:mt-16">
          <section className={`rounded-[36px] p-8 text-center ${LIGHT_CARD}`}>
            <div className={`mx-auto flex size-20 items-center justify-center rounded-full ${CHROME}`}>
              <PawPrint className="size-9 fill-black/85 text-black/85" />
            </div>
            <h1 className="mt-5 font-heading text-2xl font-semibold">Your bag is empty</h1>
            <p className="mt-2 text-sm text-black/60">Add a bag of {product.name} and come back to check out.</p>
            <Link
              href={PRODUCT_DETAILS_HREF}
              className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-black px-8 font-heading text-sm font-semibold text-white transition hover:bg-black/85"
            >
              Shop now
            </Link>
          </section>
        </div>
      </main>
    );
  }

  /* ───────── Checkout ───────── */
  const buttonLabel =
    step === "details"
      ? "Continue to payment"
      : total === 0
        ? "Place order"
        : payment === "cod"
          ? `Place order · ${fmt(total)}`
          : `Pay ${fmt(total)} with Razorpay`;

  const summary = (
    <section className={`rounded-[32px] p-5 text-white sm:p-6 ${DARK_CARD}`}>
      <h2 className="font-heading text-lg font-semibold">Order summary</h2>

      <div className="mt-4 flex items-center gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-[#CFE5F8]">
          {product.image && <Image src={product.image} alt={product.name} fill sizes="80px" className="object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-base font-semibold">{product.name}</p>
          {product.netWeight && <p className="text-xs text-white/55">Net wt. {product.netWeight}</p>}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center rounded-full bg-white/10 ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => changeQuantity(-1)}
                disabled={quantity <= 1 || submitting}
                aria-label="One bag fewer"
                className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums">{quantity || "–"}</span>
              <button
                type="button"
                onClick={() => changeQuantity(1)}
                disabled={quantity >= 20 || submitting}
                aria-label="One more bag"
                className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
            <p className="font-heading text-base font-semibold tabular-nums">{fmt(subtotal)}</p>
          </div>
        </div>
      </div>

      {/* Coupon */}
      <div className="mt-5 border-t border-white/10 pt-4">
        {promo ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15">
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <Tag className="size-4 shrink-0 text-[#A9D3F4]" />
              <span className="truncate">
                <span className="font-semibold">{promo.code}</span>
                <span className="text-white/55"> applied</span>
              </span>
            </span>
            <button
              type="button"
              onClick={() => setPromo(null)}
              aria-label="Remove coupon"
              className="flex size-7 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : promoOpen ? (
          <div>
            <div className="flex gap-2">
              <input
                value={promoInput}
                onChange={(event) => setPromoInput(event.target.value.toUpperCase())}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void applyPromo(promoInput);
                  }
                }}
                placeholder="Coupon code"
                aria-label="Coupon code"
                className="h-11 min-w-0 flex-1 rounded-full bg-white/10 px-4 text-[16px] uppercase tracking-wide text-white outline-none ring-1 ring-white/20 placeholder:normal-case placeholder:tracking-normal placeholder:text-white/40 focus:ring-white/60 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => void applyPromo(promoInput)}
                disabled={checkingPromo || !promoInput.trim()}
                className="flex h-11 items-center justify-center rounded-full bg-white px-5 font-heading text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-50 cursor-pointer"
              >
                {checkingPromo ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
              </button>
            </div>
            {promoMessage && <p className="mt-2 text-xs text-rose-300">{promoMessage}</p>}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setPromoOpen(true)}
            className="flex items-center gap-2 text-sm font-semibold text-white/80 transition hover:text-white cursor-pointer"
          >
            <Tag className="size-4" />
            Have a coupon code?
          </button>
        )}
      </div>

      {/* Totals */}
      <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
        <div className="flex justify-between text-white/70">
          <dt>Subtotal</dt>
          <dd className="tabular-nums">{fmt(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-[#A9D3F4]">
            <dt>{promo ? `Coupon (${promo.code})` : `${AUTOMATIC_DISCOUNT.percentage}% off`}</dt>
            <dd className="tabular-nums">−{fmt(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-white/70">
          <dt>Delivery</dt>
          <dd className="font-semibold text-white">Free</dd>
        </div>
        <div className="flex items-end justify-between border-t border-white/10 pt-3">
          <dt>
            <span className="block font-heading text-base font-semibold text-white">Total</span>
            <span className="text-[11px] text-white/45">Including GST</span>
          </dt>
          <dd className="font-heading text-2xl font-semibold tabular-nums">{fmt(total)}</dd>
        </div>
        {savings + discount > 0 && (
          <p className="rounded-xl bg-[#A9D3F4]/15 px-3 py-2 text-center text-xs font-semibold text-[#CFE5F8]">
            You save {fmt(savings + discount)} on this order
          </p>
        )}
      </dl>

      <ul className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center text-[11px] text-white/55">
        <li className="flex flex-col items-center gap-1">
          <Truck className="size-4 text-white/75" />
          Free delivery
        </li>
        <li className="flex flex-col items-center gap-1">
          <ShieldCheck className="size-4 text-white/75" />
          Secure payment
        </li>
        <li className="flex flex-col items-center gap-1">
          <PawPrint className="size-4 text-white/75" />
          Cat approved
        </li>
      </ul>
    </section>
  );

  const fullAddress = [details.address1, details.address2, details.city, details.state, details.postalCode].filter(Boolean).join(", ");

  /* Error, main button and the small print: end of the left column on every screen. */
  const actions = (
    <div>
      {error && (
        <p role="alert" className="mb-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting || quantity === 0}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black font-heading text-base font-semibold text-white shadow-[0_10px_24px_rgba(17,17,17,0.25)] transition hover:bg-black/85 disabled:opacity-60 cursor-pointer"
      >
        {submitting ? (
          <Loader2 className="size-5 animate-spin" />
        ) : step === "payment" && payment === "online" && total > 0 ? (
          <Lock className="size-4" />
        ) : null}
        {submitting ? "Placing your order…" : buttonLabel}
        {!submitting && step === "details" && <ChevronRight className="size-5" />}
      </button>
      <p className="mt-3 text-center text-xs text-black/45">
        By placing your order you agree to our{" "}
        <Link href="/terms-and-conditions" className="underline underline-offset-2 hover:text-black">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/return-and-refund-policy" className="underline underline-offset-2 hover:text-black">
          Refund policy
        </Link>
        .
      </p>
    </div>
  );

  const radioDot = (on: boolean) => (
    <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-black" : "border-black/25"}`}>
      {on && <span className="size-2.5 rounded-full bg-black" />}
    </span>
  );

  const detailsStep = (
    <>
      <Section
        step={1}
        title="Contact"
        aside={
          !session ? (
            <Link href="/login?next=/checkout" className="text-xs font-semibold text-black/60 underline underline-offset-4 hover:text-black">
              Log in
            </Link>
          ) : null
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email">
            <input required type="email" autoComplete="email" value={details.email} onChange={set("email")} placeholder="you@example.com" className={FIELD} />
          </Field>
          <Field label="Phone">
            <input
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              minLength={8}
              maxLength={20}
              pattern="[+\d\s()\-]{8,20}"
              title="Enter a valid phone number"
              value={details.phone}
              onChange={set("phone")}
              placeholder="98765 43210"
              className={FIELD}
            />
          </Field>
        </div>
        <p className="mt-2 text-xs text-black/45">We&apos;ll send order updates here, and the courier may call before delivery.</p>
      </Section>

      <Section step={2} title="Delivery address">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="First name">
            <input required autoComplete="given-name" maxLength={80} value={details.firstName} onChange={set("firstName")} className={FIELD} />
          </Field>
          <Field label="Last name" optional>
            <input autoComplete="family-name" maxLength={80} value={details.lastName} onChange={set("lastName")} className={FIELD} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <input required autoComplete="address-line1" minLength={3} maxLength={200} value={details.address1} onChange={set("address1")} placeholder="House no., street, area" className={FIELD} />
          </Field>
          <Field label="Landmark / apartment" optional className="sm:col-span-2">
            <input autoComplete="address-line2" maxLength={200} value={details.address2} onChange={set("address2")} className={FIELD} />
          </Field>
          <Field label="City">
            <input required autoComplete="address-level2" maxLength={100} value={details.city} onChange={set("city")} className={FIELD} />
          </Field>
          <Field label="PIN code">
            <input
              required
              inputMode="numeric"
              autoComplete="postal-code"
              pattern="\d{6}"
              maxLength={6}
              title="Enter your 6-digit PIN code"
              value={details.postalCode}
              onChange={(event) => setDetails((current) => ({ ...current, postalCode: event.target.value.replace(/\D/g, "") }))}
              placeholder="110001"
              className={FIELD}
            />
          </Field>
          <Field label="State" className="sm:col-span-2">
            <StateSelect value={details.state} onChange={set("state")} autoComplete="address-level1" />
          </Field>
        </div>
      </Section>
    </>
  );

  const paymentStep = (
    <>
      {/* What we're sending where, with a way back. */}
      <section className={`divide-y divide-black/10 rounded-[30px] px-5 sm:px-6 ${LIGHT_CARD}`}>
        {[
          { label: "Contact", value: [details.email, details.phone].filter(Boolean).join(" · ") },
          { label: "Ship to", value: `${[details.firstName, details.lastName].filter(Boolean).join(" ")}, ${fullAddress}` },
        ].map((row) => (
          <div key={row.label} className="flex items-start gap-3 py-4 text-sm">
            <span className="w-16 shrink-0 text-black/50">{row.label}</span>
            <span className="min-w-0 flex-1 break-words text-black/85">{row.value}</span>
            <button
              type="button"
              onClick={() => goTo("details")}
              className="shrink-0 text-xs font-semibold underline underline-offset-4 hover:text-black/60 cursor-pointer"
            >
              Change
            </button>
          </div>
        ))}
      </section>

      <section className={`rounded-[30px] p-5 sm:p-6 ${LIGHT_CARD}`}>
        <h2 className="flex items-center gap-2.5 font-heading text-lg font-semibold">
          <span className="flex size-7 items-center justify-center rounded-full bg-black text-xs font-bold text-white">3</span>
          Payment
        </h2>
        <p className="mt-1 text-xs text-black/50">All transactions are secure and encrypted.</p>

        {total === 0 ? (
          <p className="mt-4 rounded-2xl bg-white/80 p-4 text-sm text-black/70">Your coupon covers the whole order, so there&apos;s nothing to pay.</p>
        ) : (
          <div role="radiogroup" aria-label="Payment method" className="mt-4 overflow-hidden rounded-2xl border border-black/10 bg-white/75">
            {/* Razorpay */}
            <button
              type="button"
              role="radio"
              aria-checked={payment === "online"}
              disabled={!onlinePaymentEnabled}
              onClick={() => setPayment("online")}
              className={`flex w-full items-center gap-3 px-4 py-4 text-left transition sm:px-5 ${onlinePaymentEnabled ? "hover:bg-white cursor-pointer" : "cursor-not-allowed"} ${payment === "online" ? "bg-white" : ""}`}
            >
              {radioDot(payment === "online")}
              <span className={`min-w-0 flex-1 ${onlinePaymentEnabled ? "" : "opacity-50"}`}>
                <span className="flex items-center gap-2 font-heading text-sm font-semibold">
                  Razorpay Secure
                  {!onlinePaymentEnabled && (
                    <span className="rounded-full bg-black/10 px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wide text-black/60">
                      Coming soon
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-black/55">UPI (Google Pay, PhonePe, Paytm), cards, net banking &amp; wallets</span>
              </span>
              <span className={`hidden items-center gap-1.5 text-black/55 sm:flex ${onlinePaymentEnabled ? "" : "opacity-50"}`}>
                <QrCode className="size-4" />
                <CreditCard className="size-4" />
                <Landmark className="size-4" />
              </span>
            </button>
            {payment === "online" && (
              <p className="border-t border-black/5 bg-[#F4F8FC] px-4 py-3.5 text-xs leading-relaxed text-black/65 sm:px-5">
                After you tap <span className="font-semibold text-black">Pay with Razorpay</span>, a secure Razorpay window opens with every payment option: Google Pay, PhonePe, Paytm, QR code, debit and credit cards, and net banking.
              </p>
            )}

            {/* Cash on delivery */}
            <button
              type="button"
              role="radio"
              aria-checked={payment === "cod"}
              onClick={() => setPayment("cod")}
              className={`flex w-full items-center gap-3 border-t border-black/10 px-4 py-4 text-left transition hover:bg-white sm:px-5 cursor-pointer ${payment === "cod" ? "bg-white" : ""}`}
            >
              {radioDot(payment === "cod")}
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-sm font-semibold">Cash on delivery</span>
                <span className="mt-0.5 block text-xs text-black/55">Pay when your order arrives</span>
              </span>
              <Banknote className="hidden size-5 text-black/55 sm:block" />
            </button>
            {payment === "cod" && (
              <p className="border-t border-black/5 bg-[#F4F8FC] px-4 py-3.5 text-xs leading-relaxed text-black/65 sm:px-5">
                Pay the courier in cash or by UPI when your Clean Bean arrives. Please keep {fmt(total)} ready.
              </p>
            )}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/60 px-4 py-3 text-xs sm:px-5">
          <span className="flex items-center gap-2 font-semibold text-black/70">
            <Lock className="size-3.5" />
            100% encrypted &amp; secure checkout
          </span>
          {onlinePaymentEnabled && <span className="font-semibold uppercase tracking-wider text-black/40">Razorpay</span>}
        </div>

        {/* Billing address */}
        <h3 className="mt-6 font-heading text-base font-semibold">Billing address</h3>
        <div role="radiogroup" aria-label="Billing address" className="mt-3 overflow-hidden rounded-2xl border border-black/10 bg-white/75">
          {[
            { same: true, label: "Same as delivery address" },
            { same: false, label: "Use a different billing address" },
          ].map((option, index) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={billingSame === option.same}
              onClick={() => setBillingSame(option.same)}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm transition hover:bg-white sm:px-5 cursor-pointer ${index > 0 ? "border-t border-black/10" : ""} ${billingSame === option.same ? "bg-white font-semibold" : ""}`}
            >
              {radioDot(billingSame === option.same)}
              {option.label}
            </button>
          ))}
          {!billingSame && (
            <div className="grid gap-3 border-t border-black/10 bg-[#F4F8FC] p-4 sm:grid-cols-2 sm:p-5">
              <Field label="Full name" className="sm:col-span-2">
                <input required autoComplete="billing name" maxLength={160} value={billing.name} onChange={setBill("name")} className={FIELD} />
              </Field>
              <Field label="Address" className="sm:col-span-2">
                <input required autoComplete="billing address-line1" minLength={3} maxLength={200} value={billing.address1} onChange={setBill("address1")} placeholder="House no., street, area" className={FIELD} />
              </Field>
              <Field label="Landmark / apartment" optional className="sm:col-span-2">
                <input autoComplete="billing address-line2" maxLength={200} value={billing.address2} onChange={setBill("address2")} className={FIELD} />
              </Field>
              <Field label="City">
                <input required autoComplete="billing address-level2" maxLength={100} value={billing.city} onChange={setBill("city")} className={FIELD} />
              </Field>
              <Field label="PIN code">
                <input
                  required
                  inputMode="numeric"
                  autoComplete="billing postal-code"
                  pattern="\d{6}"
                  maxLength={6}
                  title="Enter the 6-digit PIN code"
                  value={billing.postalCode}
                  onChange={(event) => setBilling((current) => ({ ...current, postalCode: event.target.value.replace(/\D/g, "") }))}
                  className={FIELD}
                />
              </Field>
              <Field label="State" className="sm:col-span-2">
                <StateSelect value={billing.state} onChange={setBill("state")} autoComplete="billing address-level1" />
              </Field>
            </div>
          )}
        </div>
      </section>
    </>
  );

  return (
    <main className={`min-h-svh ${PAGE_BG} pb-12 text-black`}>
      {header}

      <form onSubmit={submit} className="mx-auto mt-5 w-full max-w-6xl px-4 sm:mt-8 sm:px-8">
        <div className="mb-5 sm:mb-7">
          <h1 className="font-heading text-3xl font-semibold sm:text-4xl">Checkout</h1>
          {/* Steps */}
          <ol className="mt-2 flex items-center gap-2 text-sm">
            <li>
              <button
                type="button"
                onClick={() => step === "payment" && goTo("details")}
                className={`font-semibold ${step === "details" ? "text-black" : "text-black/45 underline-offset-4 hover:underline cursor-pointer"}`}
              >
                Details
              </button>
            </li>
            <ChevronRight className="size-4 text-black/30" aria-hidden="true" />
            <li className={`font-semibold ${step === "payment" ? "text-black" : "text-black/40"}`}>Payment</li>
          </ol>
        </div>

        {/* Phones: a compact total that expands into the full summary. */}
        <button
          type="button"
          onClick={() => setSummaryOpen((open) => !open)}
          aria-expanded={summaryOpen}
          className={`mb-4 flex w-full items-center justify-between rounded-[24px] px-4 py-3.5 text-left lg:hidden cursor-pointer ${LIGHT_CARD}`}
        >
          <span className="flex items-center gap-3">
            <span className="relative size-11 overflow-hidden rounded-xl bg-[#CFE5F8]">
              {product.image && <Image src={product.image} alt="" fill sizes="44px" className="object-cover" />}
            </span>
            <span>
              <span className="block text-sm font-semibold">
                {quantity} {quantity === 1 ? "bag" : "bags"} · {product.name}
              </span>
              <span className="flex items-center gap-1 text-xs text-black/55">
                {summaryOpen ? "Hide" : "Show"} order summary
                <ChevronDown className={`size-3.5 transition-transform ${summaryOpen ? "rotate-180" : ""}`} />
              </span>
            </span>
          </span>
          <span className="font-heading text-lg font-semibold tabular-nums">{fmt(total)}</span>
        </button>
        {summaryOpen && <div className="mb-4 lg:hidden">{summary}</div>}

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6">
          <div className="space-y-4">
            {step === "details" ? detailsStep : paymentStep}
            {actions}
          </div>

          <div className="hidden lg:sticky lg:top-6 lg:block">{summary}</div>
        </div>
      </form>
    </main>
  );
}

function StateSelect({
  value,
  onChange,
  autoComplete,
}: {
  value: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  autoComplete: string;
}) {
  return (
    <span className="relative block">
      <select required autoComplete={autoComplete} value={value} onChange={onChange} className={`${FIELD} appearance-none pr-10 ${value ? "" : "text-black/35"}`}>
        <option value="" disabled>
          Select state
        </option>
        {INDIAN_STATES.map((state) => (
          <option key={state} value={state} className="text-black">
            {state}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-black/45" />
    </span>
  );
}
