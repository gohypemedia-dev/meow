"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCart } from "@/context/CartContext";
import CartIcon from "@/components/CartIcon";
import ProfileMenu from "@/components/ProfileMenu";
import { useCleanBean, formatPrice } from "@/lib/useCleanBean";
import { usePageContent } from "@/lib/site-content-context";

export default function ProductPage() {
  const { totalItems, openCart, addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [addedAnimation, setAddedAnimation] = useState(false);
  // Name, description, price, photo and net weight: Dashboard → Products.
  // Buttons and cart labels: Dashboard → Website content → Product page.
  const cleanBean = useCleanBean();
  const page = usePageContent("productPage");
  const fmt = (n: number) => formatPrice(n, cleanBean.currencyCode);
  const productData = {
    title: cleanBean.name.toUpperCase(),
    description: cleanBean.description,
  };

  const price = cleanBean.price;
  const totalPrice = price * quantity;

  const handleAddToCart = () => {
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 900);

    addToCart(
      {
        productId: "clean-bean-original",
        name: `${cleanBean.name} - ${page.text("cart", "scent")}`,
        flavor: {
          id: "original",
          name: page.text("cart", "scent"),
          color: "#A9D3F4",
          hueFilter: "hue-rotate(0deg)",
        },
        size: {
          id: "standard",
          name: page.text("cart", "size"),
          volume: page.text("cart", "volume"),
        },
        price: price,
        image: cleanBean.image,
        quantity: quantity,
      },
      true
    );
  };

  return (
    <div className="min-h-screen w-screen bg-[#111317] text-white flex flex-col justify-between overflow-x-hidden select-none relative">
      {/* Layer 1: Ambient Background Color Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70vw] h-[70vh] rounded-full blur-[180px] bg-[#A9D3F4]/25" />
      </div>

      {/* Layer 2: Global Header / Navbar */}
      <nav className="relative z-50 px-4 sm:px-8 md:px-12 flex items-center justify-between min-h-[108px] xs:min-h-[118px] sm:min-h-[96px] md:min-h-[112px] shrink-0 pt-2.5 sm:pt-3">
        <Link href="/" className="flex items-center cursor-pointer group h-full py-0.5 shrink-0">
          <Image
            src="/meowganics_logo_transparent.png"
            alt="Meow Ganics Logo"
            width={1776}
            height={725}
            className="w-[72vw] xs:w-[74vw] max-w-[315px] sm:max-w-none sm:w-[260px] md:w-[285px] lg:w-[340px] h-auto max-h-[114px] xs:max-h-[126px] sm:max-h-[84px] md:max-h-[92px] lg:max-h-[139px] object-contain object-left transition-transform duration-300 group-hover:scale-105 origin-left drop-shadow-[0_2px_6px_rgba(0,0,0,0.10)]"
            priority
          />
        </Link>

        <div className="flex items-center gap-3 md:gap-4">
          <Link
            href="/"
            className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-full font-heading font-bold text-xs md:text-sm bg-white/10 hover:bg-white/20 text-white transition-all border border-white/15"
          >
            <svg className="w-3.5 h-3.5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>{page.text("main", "backLink")}</span>
          </Link>

          {/* Cat Symbol Profile Menu (Frameless) */}
          <ProfileMenu theme="frameless" iconClassName="w-6.5 h-6.5 text-white" />

          {/* Shopping Bag Icon (Frameless) */}
          <button
            onClick={openCart}
            className="relative p-1 hover:scale-110 active:scale-95 transition-transform flex items-center justify-center cursor-pointer text-white"
            aria-label="Open Cart"
          >
            {/* Doodle Style Cart Icon */}
            <CartIcon className="w-6.5 h-6.5" />
            <span className="absolute -top-1.5 -right-2 bg-white text-brand-black text-[10px] md:text-xs font-heading font-black min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-xs">
              {totalItems}
            </span>
          </button>
        </div>
      </nav>

      {/* Layer 3: Main Product Showcase */}
      <main className="relative z-30 max-w-7xl mx-auto w-full flex-1 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-14 px-4 sm:px-8 md:px-12 py-6 md:py-10 my-auto">
        
        {/* Left: Minimal Frosted Glass Product Details Card */}
        <motion.div
          initial={{ opacity: 0, x: -35 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="w-full lg:w-[460px] xl:w-[500px] bg-white/10 hover:bg-white/[0.13] backdrop-blur-2xl border border-white/20 rounded-3xl p-6 sm:p-8 md:p-9 shadow-[0_30px_70px_rgba(0,0,0,0.65)] flex flex-col justify-between shrink-0 relative overflow-hidden transition-all duration-300"
        >
          <div>
            {/* Product Title */}
            <h1 className="text-3xl sm:text-4xl md:text-[42px] font-heading font-black tracking-tight text-white mb-3 sm:mb-4 leading-tight drop-shadow-md">
              {productData.title}
            </h1>

            {/* Product Description */}
            <p className="text-sm sm:text-base text-white/80 font-sans font-normal leading-relaxed mb-6">
              {productData.description}
            </p>
          </div>

          {/* Dashed line divider */}
          <div className="border-t border-dashed border-white/20 w-full my-3 sm:my-4" />

          {/* Quantity & Add to Cart Section */}
          <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col shrink-0">
                <span className="text-[10px] font-mono uppercase tracking-widest text-white/50">
                  Price
                </span>
                <span className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl md:text-4xl font-heading font-black text-white tracking-tight">
                    {fmt(price)}
                  </span>
                  {cleanBean.compareAtPrice && cleanBean.compareAtPrice > price && (
                    <span className="text-sm sm:text-base font-heading font-bold text-white/45 line-through">
                      {fmt(cleanBean.compareAtPrice)}
                    </span>
                  )}
                </span>
                {cleanBean.netWeight && (
                  <span className="mt-1 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-widest text-[#A9D3F4]">
                    Net Wt. {cleanBean.netWeight}
                  </span>
                )}
              </div>

              {/* Quantity Counter */}
              <div className="flex items-center bg-white/10 border border-white/20 rounded-full h-11 sm:h-12 w-28 sm:w-32 justify-between px-1 backdrop-blur-md">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-full flex items-center justify-center hover:bg-white/15 rounded-full transition-colors font-bold text-lg text-white cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <div className="flex-1 text-center font-mono font-bold text-sm sm:text-base text-white">
                  {quantity}
                </div>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-8 h-full flex items-center justify-center hover:bg-white/15 rounded-full transition-colors font-bold text-lg text-white cursor-pointer"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Add To Cart Primary Button */}
            <button
              onClick={handleAddToCart}
              className={`w-full py-3.5 sm:py-4 px-6 rounded-full font-heading font-black text-sm sm:text-base flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_8px_30px_rgba(255,255,255,0.22)] cursor-pointer ${
                addedAnimation
                  ? "bg-[#2B7A5D] text-white"
                  : "bg-white text-brand-black hover:bg-white/95"
              }`}
            >
              <CartIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span>
                {addedAnimation
                  ? page.text("main", "addedText")
                  : `${page.text("main", "addButton")} • ${fmt(totalPrice)}`}
              </span>
            </button>

            {/* Quick Links below dotted line & Add to Cart button */}
            <div className="pt-2 sm:pt-3 border-t border-white/10 mt-2 sm:mt-3 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 text-[10px] sm:text-[11px] font-sans text-white/50">
              <Link href="/privacy-policy" className="hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <span className="text-white/30">•</span>
              <Link href="/terms-and-conditions" className="hover:text-white transition-colors">
                Terms & Conditions
              </Link>
              <span className="text-white/30">•</span>
              <Link href="/return-and-refund-policy" className="hover:text-white transition-colors">
                Return & Refund
              </Link>
              <span className="text-white/30">•</span>
              <Link href="/contact-us" className="hover:text-white transition-colors">
                Contact Us
              </Link>
            </div>
          </div>
        </motion.div>

        {/* Right: Centerpiece First Slide Image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, x: 35 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: "easeOut" }}
          className="relative flex-1 flex items-center justify-center max-w-[340px] sm:max-w-[460px] lg:max-w-[560px] xl:max-w-[620px] aspect-[4/5] max-h-[62vh]"
        >
          {/* Ambient Image Backdrop glow */}
          <div className="absolute inset-0 bg-[#A9D3F4]/15 rounded-full blur-3xl scale-90 pointer-events-none" />

          <div className="relative w-full h-full animate-float drop-shadow-[0_25px_60px_rgba(0,0,0,0.85)]">
            <Image
              src={cleanBean.image}
              alt={cleanBean.name}
              fill
              sizes="(max-width: 1024px) 380px, 620px"
              className="object-contain"
              priority
            />
          </div>
        </motion.div>
      </main>

      {/* Layer 4: Footer Return Link & Legal Links */}
      <footer className="relative z-40 max-w-7xl mx-auto w-full pb-4 sm:pb-6 px-4 sm:px-8 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/50">
        <Link
          href="/"
          className="hover:text-white transition-colors flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider"
        >
          <svg className="w-3.5 h-3.5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>{page.text("main", "returnHome")}</span>
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] sm:text-[11px]">
          <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms-and-conditions" className="hover:text-white transition-colors">Terms & Conditions</Link>
          <span>•</span>
          <Link href="/return-and-refund-policy" className="hover:text-white transition-colors">Return & Refund</Link>
          <span>•</span>
          <Link href="/contact-us" className="hover:text-white transition-colors">Contact Us</Link>
        </div>
      </footer>
    </div>
  );
}
