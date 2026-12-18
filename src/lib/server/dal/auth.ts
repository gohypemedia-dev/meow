import "server-only"

import { cache } from "react"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { getAuth } from "@/lib/auth"
import { hasPermission, type PermissionKey } from "@/lib/permissions"
import { isStaffRole, isSuperAdminRole } from "@/lib/roles"
import { getPrisma } from "@/lib/server/db"

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  image: true,
  role: true,
  phone: true,
  permissions: true,
} as const

/**
 * Local development only: with DEV_ADMIN_BYPASS=true every request acts as a
 * full administrator, so the dashboard can be used without signing in.
 * Never active in production builds, whatever the env var says.
 */
function isDevAdminBypass() {
  return process.env.NODE_ENV !== "production" && process.env.DEV_ADMIN_BYPASS === "true"
}

const devAdminCache = globalThis as unknown as {
  devAdminPromise?: ReturnType<typeof upsertDevAdmin>
}

function upsertDevAdmin() {
  return getPrisma().user.upsert({
    where: { email: "dev-admin@localhost" },
    update: { role: "ADMIN" },
    create: { email: "dev-admin@localhost", name: "Dev Admin", role: "ADMIN", emailVerified: true },
    select: USER_SELECT,
  })
}

/** Upserts the dev admin once per server process instead of on every request. */
function getDevAdmin(): ReturnType<typeof upsertDevAdmin> {
  if (!devAdminCache.devAdminPromise) {
    const pending = upsertDevAdmin()
    devAdminCache.devAdminPromise = pending
    pending.catch(() => {
      if (devAdminCache.devAdminPromise === pending) devAdminCache.devAdminPromise = undefined
    })
  }
  return devAdminCache.devAdminPromise
}

/**
 * The signed-in user from the real session. The storefront (profile, account,
 * checkout, log in/out) always uses this, so signing out works even when the
 * dev admin bypass is on.
 */
export const getCurrentUser = cache(async () => {
  const requestHeaders = await headers()
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  })

  if (!session?.user.id) {
    return null
  }

  return getPrisma().user.findUnique({
    where: { id: session.user.id },
    select: USER_SELECT,
  })
})

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>

/**
 * The user for dashboard access checks. With DEV_ADMIN_BYPASS (local dev
 * only) this is the dev admin when nobody is signed in; otherwise it's the
 * signed-in user.
 */
export const getDashboardUser = cache(async () => {
  const user = await getCurrentUser()
  if (user || !isDevAdminBypass()) return user
  return getDevAdmin()
})

export async function requireUser() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  return user
}

/**
 * Dashboard access: ADMIN and SUB_ADMIN. Redirects for page rendering.
 */
export async function requireAdmin() {
  const user = await getDashboardUser()

  if (!user) {
    redirect("/login")
  }

  if (!isStaffRole(user.role)) {
    redirect("/")
  }

  return user
}

/**
 * Full administrator only. Redirects sub-admins back to the dashboard home.
 */
export async function requireSuperAdmin() {
  const user = await requireAdmin()

  if (!isSuperAdminRole(user.role)) {
    redirect("/dashboard?denied=admin")
  }

  return user
}

/**
 * Page-level permission check. ADMIN always passes; SUB_ADMIN must hold the
 * permission. Redirects to the dashboard home with a `denied` flag.
 */
export async function requirePermission(permission: PermissionKey) {
  const user = await requireAdmin()

  if (!hasPermission(user, permission)) {
    redirect(`/dashboard?denied=${encodeURIComponent(permission)}`)
  }

  return user
}

/**
 * Dashboard access for mutations: ADMIN and SUB_ADMIN. Throws for Server
 * Actions and Route Handlers.
 */
export async function assertAdmin() {
  const user = await getDashboardUser()

  if (!user) {
    throw new Error("Unauthorized")
  }

  if (!isStaffRole(user.role)) {
    throw new Error("Forbidden")
  }

  return user
}

/**
 * Destructive or store-wide mutations: ADMIN only.
 */
export async function assertSuperAdmin() {
  const user = await assertAdmin()

  if (!isSuperAdminRole(user.role)) {
    throw new Error("SuperAdminRequired")
  }

  return user
}

/**
 * Mutation-level permission check. Throws `PermissionDenied:<key>` so the
 * action layer can show which permission is missing.
 */
export async function assertPermission(permission: PermissionKey) {
  const user = await assertAdmin()

  if (!hasPermission(user, permission)) {
    throw new Error(`PermissionDenied:${permission}`)
  }

  return user
}

export function permissionErrorMessage(error: unknown): string | null {
  if (!(error instanceof Error)) return null
  if (error.message === "Unauthorized") return "Sign in to continue."
  if (error.message === "Forbidden") return "Administrator access is required."
  if (error.message === "SuperAdminRequired") return "Only a full administrator can do this."
  if (error.message.startsWith("PermissionDenied:")) {
    const key = error.message.slice("PermissionDenied:".length)
    return `You don't have the "${key}" permission. Ask an administrator to grant it.`
  }
  return null
}
