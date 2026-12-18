"use client";

import React, { useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { usePageContent } from "@/lib/site-content-context";

export default function ContactUsPage() {
  const [copied, setCopied] = useState<string | null>(null);

  // Everything on this page: Dashboard → Website content → Contact page.
  const page = usePageContent("contactPage");
  const email = page.text("email", "address").trim();
  const phone = page.text("phone", "number").trim();
  const cleanPhone = phone.replace(/\D/g, "");
  const showEmail = page.show("email") && Boolean(email);
  const showPhone = page.show("phone") && Boolean(cleanPhone);

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2500);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#111317] text-white flex flex-col justify-between selection:bg-[#A9D3F4] selection:text-black">
      {/* Header - Matching Home Page Logo & Nav Controls */}
      <PageHeader />

      {/* Main Content */}
      <main className="relative z-10 max-w-3xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 flex-1">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-black tracking-tight mb-3">
          {page.text("intro", "heading")}
        </h1>
        <p className="text-sm sm:text-base text-white/70 leading-relaxed mb-8">
          {page.text("intro", "text")}
        </p>

        {/* Contact Methods */}
        <div className="space-y-4 mb-8">
          {/* Email */}
          {showEmail && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="block text-xs font-mono uppercase text-white/50 mb-1">
                Email
              </span>
              <a
                href={`mailto:${email}`}
                className="text-lg sm:text-xl font-heading font-bold text-white hover:text-[#A9D3F4] transition-colors"
              >
                {email}
              </a>
              <p className="text-xs text-white/50 mt-1">
                {page.text("email", "note")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`mailto:${email}`}
                className="px-4 py-2 rounded-xl bg-white text-black text-xs font-heading font-bold hover:bg-white/90 transition-all"
              >
                Send Email
              </a>
              <button
                onClick={() => handleCopy(email, "email")}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white font-heading font-medium border border-white/10 transition-all cursor-pointer"
              >
                {copied === "email" ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          )}

          {/* Phone & WhatsApp */}
          {showPhone && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="block text-xs font-mono uppercase text-white/50 mb-1">
                Phone & WhatsApp
              </span>
              <a
                href={`tel:+${cleanPhone}`}
                className="text-lg sm:text-xl font-heading font-bold text-white hover:text-[#A9D3F4] transition-colors"
              >
                {phone}
              </a>
              <p className="text-xs text-white/50 mt-1">
                {page.text("phone", "note")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/${cleanPhone}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-[#25D366] text-black text-xs font-heading font-bold hover:opacity-90 transition-all"
              >
                WhatsApp
              </a>
              <a
                href={`tel:+${cleanPhone}`}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white font-heading font-medium border border-white/10 transition-all"
              >
                Call
              </a>
              <button
                onClick={() => handleCopy(phone, "phone")}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white font-heading font-medium border border-white/10 transition-all cursor-pointer"
              >
                {copied === "phone" ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          )}
        </div>

        {/* Operating Hours / Note */}
        {page.show("hours") && (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 text-sm text-white/70 space-y-2">
          <h2 className="text-sm font-heading font-bold text-white uppercase tracking-wider">
            {page.text("hours", "heading")}
          </h2>
          <p className="text-xs sm:text-sm">
            {page.text("hours", "hours")}
          </p>
          {page.text("hours", "note") && (
          <p className="text-xs text-white/50 pt-2 border-t border-white/10">
            {page.text("hours", "note")}
          </p>
          )}
        </div>
        )}
      </main>

      {/* Footer Navigation */}
      <footer className="relative z-10 border-t border-white/10 py-6 px-4 sm:px-8 text-center text-xs text-white/50">
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mb-3">
          <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms-and-conditions" className="hover:text-white transition-colors">Terms & Conditions</Link>
          <span>•</span>
          <Link href="/return-and-refund-policy" className="hover:text-white transition-colors">Return & Refund Policy</Link>
          <span>•</span>
          <Link href="/contact-us" className="text-white font-medium">Contact Us</Link>
        </div>
        <p>© {new Date().getFullYear()} Meowganics. All rights reserved.</p>
      </footer>
    </div>
  );
}
