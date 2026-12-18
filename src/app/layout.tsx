import type { Metadata } from "next";
import { Fredoka, Nunito_Sans } from "next/font/google";
import "./globals.css";
import SmoothScroll from "@/components/SmoothScroll";
import { CartProvider } from "@/context/CartContext";
import CartDrawer from "@/components/CartDrawer";
import ProfileDrawer from "@/components/account/ProfileDrawer";
import { ProfileDrawerProvider } from "@/context/ProfileDrawerContext";
import { SiteContentProvider } from "@/lib/site-content-context";
import { StorefrontProvider } from "@/lib/useCleanBean";
import { getSiteContent } from "@/lib/server/dal/site-content";
import { getStorefrontData } from "@/lib/server/dal/storefront";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

const nunitoSans = Nunito_Sans({
  variable: "--font-nunito-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Meowganics | 100% Organic Flushable Tofu Cat Litter",
  description: "Pure nature for your feline friend. 99% dust-free, instant clumping, flushable organic tofu cat litter.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

/**
 * Storefront pages are prerendered with the product, coupons and website
 * content from the database. Dashboard saves and orders refresh them on
 * demand (cache tag "storefront"), so this daily rebuild is only a safety net.
 * Keeping it long means visits are served from Vercel's cache and the Neon
 * database can stay asleep.
 */
export const revalidate = 86400;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Both are cached across requests (tag "storefront"), so most renders skip the database.
  const [{ product, coupons }, content] = await Promise.all([getStorefrontData(), getSiteContent()]);

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fredoka.variable} ${nunitoSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-[#FEF8EA] text-brand-black">
        <SiteContentProvider content={content}>
          <StorefrontProvider product={product} coupons={coupons}>
            <CartProvider>
              <ProfileDrawerProvider>
                <SmoothScroll>
                  {children}
                </SmoothScroll>
                <CartDrawer />
                <ProfileDrawer />
              </ProfileDrawerProvider>
            </CartProvider>
          </StorefrontProvider>
        </SiteContentProvider>
      </body>
    </html>
  );
}
