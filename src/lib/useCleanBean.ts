"use client";

/**
 * Storefront data for client components: the Clean Bean product and the
 * active coupon codes, loaded in the root layout and passed down through
 * <StorefrontProvider>. Types, fallback data and formatPrice live in
 * lib/storefront.ts so server code can use them too.
 */
import { createContext, createElement, useContext } from "react";

import type { AvailableCoupon } from "@/lib/coupons";
import { CLEAN_BEAN, type CleanBeanData } from "@/lib/storefront";

export { CLEAN_BEAN, DEFAULT_FEATURE_TAGS, formatPrice, type CleanBeanData } from "@/lib/storefront";

type StorefrontData = {
  product: CleanBeanData;
  coupons: AvailableCoupon[];
};

const StorefrontContext = createContext<StorefrontData>({ product: CLEAN_BEAN, coupons: [] });

export function StorefrontProvider({
  product,
  coupons,
  children,
}: StorefrontData & { children: React.ReactNode }) {
  return createElement(StorefrontContext.Provider, { value: { product, coupons } }, children);
}

export function useCleanBean(): CleanBeanData {
  return useContext(StorefrontContext).product;
}

/** Active discount codes from Dashboard → Discounts, ready for the cart. */
export function useStorefrontCoupons(): AvailableCoupon[] {
  return useContext(StorefrontContext).coupons;
}
