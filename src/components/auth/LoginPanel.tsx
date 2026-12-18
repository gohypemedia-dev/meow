"use client"

import Link from "next/link"
import { Eye, EyeOff } from "lucide-react"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"
import { usePageContent } from "@/lib/site-content-context"

const labelClass = "mb-1.5 block text-xs font-semibold text-black/60"
const inputClass =
  "auth-form-input h-12 w-full rounded-2xl border border-black/15 bg-white px-4 text-[16px] sm:text-sm text-black outline-none transition placeholder:text-black/35 focus:border-black/60"
const linkClass = "underline underline-offset-4 text-black transition-opacity hover:opacity-70"

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.95l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  )
}

export function LoginPanel({ next = "/#product" }: { next?: string }) {
  const page = usePageContent("loginPage")
  const [password, setPassword] = useState("")
  const [isPending, setIsPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleEmailLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim().toLowerCase()
    const password = String(formData.get("password") ?? "")

    setIsPending(true)

    try {
      const result = await authClient.signIn.email({ email, password })

      if (result.error) {
        setIsPending(false)
        toast.error(result.error.message || "The email address or password is incorrect.")
        return
      }

      const role = result.data?.user.role
      const destination = role === "ADMIN" || role === "SUB_ADMIN" ? "/dashboard" : next
      window.location.replace(destination)
    } catch {
      setIsPending(false)
      toast.error("We couldn’t sign you in. Please try again.")
    }
  }

  async function handleGoogleLogin() {
    setIsPending(true)

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        // Back through /login, which sends staff to the dashboard and customers on to `next`.
        callbackURL: `/login?next=${encodeURIComponent(next)}`,
      })

      if (result?.error) {
        setIsPending(false)
        toast.error("Google login is not configured yet.")
      }
    } catch {
      setIsPending(false)
      toast.error("We couldn’t connect to Google login. Please try again.")
    }
  }

  const showEmail = page.show("email")
  const showGoogle = page.show("social")

  return (
    <div className="w-full max-w-md text-black">
      <h1 className="font-heading text-3xl font-semibold text-black">{page.text("intro", "heading")}</h1>
      <p className="mt-2 text-[14px] leading-[1.6] text-black/65">{page.text("intro", "text")}</p>

      {showEmail ? (
        <form onSubmit={handleEmailLogin} className="mt-8 lg:mt-[clamp(1rem,3.5vh,2rem)]">
          <fieldset disabled={isPending} className="space-y-5 lg:space-y-[clamp(0.75rem,2.2vh,1.25rem)]">
            <div>
              <label htmlFor="login-email" className={labelClass}>
                Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="login-password" className={labelClass}>
                Password
              </label>
              <span className="relative block">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="current-password"
                  placeholder="Your password"
                  onChange={(event) => setPassword(event.target.value)}
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={password.length === 0}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-1 top-1/2 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center text-black/55 transition-colors hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 disabled:cursor-not-allowed disabled:text-black/25"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="size-[18px] stroke-[1.7]" />
                  ) : (
                    <Eye aria-hidden="true" className="size-[18px] stroke-[1.7]" />
                  )}
                </button>
              </span>
            </div>

            <button
              type="submit"
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-black px-5 font-heading text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(17,17,17,0.18)] transition hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50"
            >
              {isPending ? "Logging in…" : page.text("email", "button")}
            </button>
          </fieldset>
        </form>
      ) : null}

      {showEmail && showGoogle ? (
        <div className="my-6 lg:my-[clamp(0.75rem,2.6vh,1.5rem)] flex items-center gap-3 text-xs text-black/45">
          <span aria-hidden="true" className="h-px flex-1 bg-black/15" />
          <span>or</span>
          <span aria-hidden="true" className="h-px flex-1 bg-black/15" />
        </div>
      ) : null}

      {showGoogle ? (
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isPending}
          className={`${showEmail ? "" : "mt-8 "}flex h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-full border border-black/20 bg-white px-4 font-heading text-[15px] font-semibold text-black transition-colors hover:bg-black/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50`}
        >
          <GoogleIcon />
          <span>{isPending ? "Connecting…" : page.text("social", "google")}</span>
        </button>
      ) : null}

      {page.show("signup") ? (
        <p className="mt-8 lg:mt-[clamp(1rem,3.5vh,2rem)] text-center text-[14px] text-black/65">
          {page.text("signup", "text")}{" "}
          <Link href="/signin" className={`${linkClass} font-medium`}>
            {page.text("signup", "link")}
          </Link>
        </p>
      ) : null}

      {page.show("terms") ? (
        <p className="mt-6 lg:mt-[clamp(0.75rem,2.6vh,1.5rem)] text-center text-[12px] leading-[1.5] text-black/50">
          {page.text("terms", "text")}{" "}
          <Link href="/terms-and-conditions" className={linkClass}>
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy-policy" className={linkClass}>
            Privacy Policy
          </Link>
          .
        </p>
      ) : null}
    </div>
  )
}
