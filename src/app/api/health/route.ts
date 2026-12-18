import { getPrisma } from "@/lib/server/db"

export const dynamic = "force-dynamic"

/**
 * Liveness check. By default it doesn't touch the database: an uptime monitor
 * pinging every few minutes would otherwise keep Neon from ever scaling to
 * zero and burn the free plan's compute hours. Use `?db=1` to also check the
 * database (do that rarely, e.g. by hand).
 */
export async function GET(request: Request) {
  if (new URL(request.url).searchParams.get("db") !== "1") {
    return Response.json({ status: "ok" })
  }
  try {
    await getPrisma().$queryRaw`SELECT 1`
    return Response.json({ status: "ok", database: "ok" })
  } catch {
    return Response.json({ status: "unavailable", database: "down" }, { status: 503 })
  }
}
