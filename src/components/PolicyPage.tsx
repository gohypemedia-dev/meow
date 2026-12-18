import React from "react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/PageHeader";
import { getSiteContent } from "@/lib/server/dal/site-content";
import { POLICY_PATHS, type PolicyBlock, type PolicyKey } from "@/lib/site-content";

const FOOTER_LINKS: Array<{ key: PolicyKey | "contact"; label: string; href: string }> = [
  { key: "privacyPolicy", label: "Privacy Policy", href: POLICY_PATHS.privacyPolicy },
  { key: "termsPolicy", label: "Terms & Conditions", href: POLICY_PATHS.termsPolicy },
  { key: "refundPolicy", label: "Return & Refund Policy", href: POLICY_PATHS.refundPolicy },
  { key: "contact", label: "Contact Us", href: "/contact-us" },
];

/** Inline formatting from the dashboard editor: **bold** and [text](url). */
function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      parts.push(
        <strong key={match.index} className="text-white">
          {match[1]}
        </strong>
      );
    } else {
      const href = match[3];
      const safe = /^(https?:|mailto:|tel:|\/)/i.test(href);
      parts.push(
        safe ? (
          <a
            key={match.index}
            href={href}
            className="text-[#A9D3F4] hover:underline"
            {...(/^https?:/i.test(href) ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            {match[2]}
          </a>
        ) : (
          match[2]
        )
      );
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function Blocks({ blocks }: { blocks: PolicyBlock[] }) {
  return (
    <>
      {blocks.map((block, index) =>
        block.type === "paragraph" ? (
          <p key={index} className="text-white/70">
            {renderInline(block.text)}
          </p>
        ) : (
          <ul key={index} className="list-disc list-inside space-y-1.5 text-white/70 ml-2">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{renderInline(item)}</li>
            ))}
          </ul>
        )
      )}
    </>
  );
}

export async function policyMetadata(key: PolicyKey): Promise<Metadata> {
  const policy = (await getSiteContent())[key];
  return { title: policy.metaTitle || policy.title, description: policy.metaDescription };
}

/** Privacy, terms and refund pages: Dashboard → Website content. */
export default async function PolicyPage({ policyKey }: { policyKey: PolicyKey }) {
  const policy = (await getSiteContent())[policyKey];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#111317] text-white flex flex-col justify-between selection:bg-[#A9D3F4] selection:text-black">
      {/* Header - Matching Home Page Logo & Nav Controls */}
      <PageHeader />

      {/* Main Content */}
      <main className="relative z-10 max-w-3xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 flex-1">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-black tracking-tight mb-2">
          {policy.title}
        </h1>
        {policy.updated ? (
          <p className="text-xs sm:text-sm font-mono text-white/50 mb-8">{policy.updated}</p>
        ) : (
          <div className="mb-6" />
        )}

        {policy.intro.map((paragraph, index) => (
          <p key={index} className="text-sm sm:text-base text-white/75 leading-relaxed mb-8">
            {renderInline(paragraph)}
          </p>
        ))}

        <div className="space-y-8 text-sm sm:text-base text-white/80 leading-relaxed">
          {policy.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3 scroll-mt-24">
              <h2 className="text-lg sm:text-xl font-heading font-bold text-white">{section.title}</h2>
              <Blocks blocks={section.blocks} />
              {section.subsections.map((sub, index) => (
                <div key={index} className="space-y-2 pt-1">
                  {sub.title ? <h3 className="text-base font-heading font-bold text-white/90">{sub.title}</h3> : null}
                  <Blocks blocks={sub.blocks} />
                </div>
              ))}
            </section>
          ))}
        </div>
      </main>

      {/* Footer Navigation */}
      <footer className="relative z-10 border-t border-white/10 py-6 px-4 sm:px-8 text-center text-xs text-white/50">
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mb-3">
          {FOOTER_LINKS.map((link, index) => (
            <React.Fragment key={link.key}>
              {index > 0 && <span>•</span>}
              <Link
                href={link.href}
                className={link.key === policyKey ? "text-white font-medium" : "hover:text-white transition-colors"}
              >
                {link.label}
              </Link>
            </React.Fragment>
          ))}
        </div>
        <p>© {new Date().getFullYear()} Meowganics. All rights reserved.</p>
      </footer>
    </div>
  );
}
