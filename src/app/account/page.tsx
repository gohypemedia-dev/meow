import type { Metadata } from "next"

import { ProfileView } from "@/components/account/ProfileView"
import { getAccountProfile } from "@/lib/server/dal/account"
import { requireUser } from "@/lib/server/dal/auth"

export const metadata: Metadata = {
  title: "My Profile | Meowganics",
  description: "Your orders, paw points and your cat's details.",
}

/** Full-page profile. The header's profile icon opens the same profile in a side panel. */
export default async function AccountPage() {
  const user = await requireUser()
  const profile = await getAccountProfile(user)

  return <ProfileView {...profile} />
}
