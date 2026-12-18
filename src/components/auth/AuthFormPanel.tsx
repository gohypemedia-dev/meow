import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"

/**
 * Right-hand column of the login and sign-up pages (the whole page on phones).
 * These pages have no site header, so the logo doubles as the way back to the shop.
 */
export function AuthFormPanel({ children }: { children: ReactNode }) {
  return (
    // data-lenis-prevent: the site's smooth scroll would otherwise swallow the wheel here.
    // On laptops, sizes and gaps follow the screen height (vh) so the whole form fits without scrolling.
    <section
      data-lenis-prevent
      className="flex min-h-full w-full flex-col bg-white px-5 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-8 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:px-16 lg:pt-[clamp(1rem,4vh,2.5rem)] lg:pb-[clamp(1rem,4vh,2.5rem)] xl:px-24"
    >
      <Link
        href="/"
        aria-label="Meowganics home"
        className="w-fit self-center transition-opacity hover:opacity-80 lg:self-start"
      >
        <Image
          src="/meowganics_logo_transparent.png"
          alt="Meowganics"
          width={1776}
          height={725}
          priority
          className="h-auto w-[86vw] max-w-[370px] max-h-[151px] object-contain sm:w-[260px] sm:max-w-none sm:max-h-[106px] lg:w-[clamp(170px,30vh,300px)] lg:max-h-none"
        />
      </Link>

      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-8 sm:max-w-[474px] sm:py-12 lg:mx-0 lg:justify-center lg:py-[clamp(1rem,4vh,3rem)]">
        {children}
      </div>
    </section>
  )
}
