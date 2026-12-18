import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"

import { resolvePage } from "@/lib/page-content"
import { isStaffRole } from "@/lib/roles"
import { safeNextPath } from "@/lib/safe-next"
import { getCurrentUser } from "@/lib/server/dal/auth"
import { getSiteContent } from "@/lib/server/dal/site-content"

import { AuthFormPanel } from "@/components/auth/AuthFormPanel"
import { LoginPanel } from "@/components/auth/LoginPanel"

export const metadata: Metadata = {
  title: "Login | Meowganics",
  description: "Sign in to your Meowganics account to manage orders, track deliveries, and access your profile.",
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next: rawNext } = await searchParams
  const next = safeNextPath(Array.isArray(rawNext) ? rawNext[0] : rawNext)

  // Signed in already (including straight back from Google): send them on.
  const user = await getCurrentUser()
  if (user) {
    redirect(isStaffRole(user.role) ? "/dashboard" : next)
  }

  const page = resolvePage("loginPage", (await getSiteContent()).loginPage)
  const showImage = page.show("image")

  return (
    <main
      className={`grid min-h-[calc(100svh-var(--header-stack-height))] w-full max-w-full overflow-x-hidden bg-white lg:h-[calc(100svh-var(--header-stack-height))] lg:min-h-0 lg:overflow-hidden ${showImage ? "lg:grid-cols-2" : ""}`}
    >
      {showImage ? (
        <section className="relative hidden min-h-full overflow-hidden bg-[#b5aa9c] lg:block">
          <Image
            src={page.text("image", "src")}
            alt={page.text("image", "alt")}
            fill
            priority
            sizes="50vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.03),rgba(0,0,0,0.14))]" />
        </section>
      ) : null}

      <AuthFormPanel>
        <LoginPanel next={next} />
      </AuthFormPanel>
    </main>
  )
}
