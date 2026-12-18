/** Default landing after login: the product details card on the home page. */
export const DEFAULT_AFTER_LOGIN = "/#product"

/**
 * Where to send someone after they log in: a same-site path only, never the
 * auth pages themselves or another domain (blocks open redirects).
 */
export function safeNextPath(value: unknown, fallback = DEFAULT_AFTER_LOGIN): string {
  if (typeof value !== "string") return fallback
  const path = value.trim()
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback
  if (/^\/(login|signin|api)(\/|\?|$)/.test(path)) return fallback
  return path
}
