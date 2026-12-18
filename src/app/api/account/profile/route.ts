import { NextResponse } from "next/server"

import { getAccountProfile } from "@/lib/server/dal/account"
import { getCurrentUser } from "@/lib/server/dal/auth"

/** Profile side panel data. 401 when signed out (the panel then shows a log-in prompt). */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ signedIn: false }, { status: 401, headers: { "Cache-Control": "no-store" } })
  }

  try {
    const profile = await getAccountProfile(user)
    return NextResponse.json({ signedIn: true, ...profile }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[account] profile failed", error)
    return NextResponse.json({ error: "Your profile couldn't be loaded." }, { status: 500 })
  }
}
