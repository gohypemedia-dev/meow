import type { ReactNode } from "react"
import { connection } from "next/server"
import { Toaster } from "sonner"

import { AdminThemeBody } from "@/components/admin-dashboard/admin-theme-body"
import { requireAdmin } from "@/lib/server/dal/auth"

export default async function DashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await connection()
  await requireAdmin()

  return (
    <div className="admin-theme admin-theme-root flex min-h-screen flex-1 flex-col font-sans">
      <AdminThemeBody />
      <Toaster position="bottom-right" />
      {children}
    </div>
  )
}
